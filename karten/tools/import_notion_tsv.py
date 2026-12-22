"""One-time import of the professional vocabulary (Notion database "Wortschatz") into D1.

Input TSV (exported from Notion): key, Begriff, Artikel, Plural, Übersetzung, Beispiel (DE),
Level 0–5, last review (YYYY-MM-DD or empty), learned (0/1).
Writes SQL for the `words` (set_id = 'prof') and `progress` tables. Conjugation comes from
conjugate.py, the fill-in sentence is the example with the word form blanked out.

  python3 -I tools/import_notion_tsv.py rows.tsv overrides.tsv /tmp/prof.sql
"""
import csv
import hashlib
import json
import re
import sys
import time

sys.path.insert(0, __file__.rsplit("/", 1)[0])
from conjugate import conjugate_phrase, split_prefix  # noqa: E402

SET = "prof"
NO_CONJ = {"angesprochen werden"}          # expressions, not a verb to conjugate
GRAM = {"abbrechen": "hat abgebrochen"}    # haben/sein that the rules can't know


def find_form(w, ex):
    w = re.sub(r"\([^)]*\)", "", w).split("/")[0].strip()
    toks = [t for t in w.split() if t != "sich"]
    if not toks:
        return None
    words = re.findall(r"[\wÄÖÜäöüß-]+", ex)
    low = (toks[-1] if len(toks) == 1 else max(toks, key=len)).lower()
    for x in words:
        if x.lower() == low:
            return x
    stem = low[:-2] if low.endswith("en") else low[:-1] if low.endswith(("n", "e")) else low
    cands = [stem]
    sep, _, base = split_prefix(low)
    if sep:
        cands.append(base[:-2] if base.endswith("en") else base)
    for c in cands:
        for x in words:
            xl = x.lower()
            if len(c) >= 3 and (xl.startswith(c) or (c in xl and len(c) >= 5)):
                return x
    return None


def q(v):
    return "NULL" if v is None else "'" + str(v).replace("'", "''") + "'"


def main():
    rows_path, over_path, out = sys.argv[1:4]
    over = {r[0]: r[1] for r in csv.reader(open(over_path, encoding="utf-8"), delimiter="\t") if r}
    now = int(time.time() * 1000)
    today = time.strftime("%Y-%m-%d")
    sql = [f"DELETE FROM words WHERE set_id = '{SET}';", f"DELETE FROM progress WHERE set_id = '{SET}';"]
    n = nv = nc = np = 0
    for i, r in enumerate(csv.reader(open(rows_path, encoding="utf-8"), delimiter="\t")):
        key, w, art, pl, t, ex, lvl, last, learned = r
        cid = hashlib.sha1(("notion:" + key).encode()).hexdigest()[:10]
        if pl.strip() in ("—", "-"):
            pl = ""
        g = GRAM.get(w, "")
        vb = None if art or w in NO_CONJ else conjugate_phrase(w, [g] if g else [], "")
        form = over.get(w) or find_form(w, ex)
        cz = None
        if form and re.search(r"(?<![\wÄÖÜäöüß-])" + re.escape(form) + r"(?![\wÄÖÜäöüß-])", ex):
            s = re.sub(r"(?<![\wÄÖÜäöüß-])" + re.escape(form) + r"(?![\wÄÖÜäöüß-])", "___", ex, count=1)
            cz = {"s": s, "a": form, "alt": []}
        sql.append("INSERT INTO words (id, set_id, w, art, pl, ipa, g, t, ex, vb, cz, created, updated) VALUES (" + ", ".join([
            q(cid), q(SET), q(w), q(art), q(pl), "''", q(g), q(t), q(ex),
            q(json.dumps(vb, ensure_ascii=False)) if vb else "NULL",
            q(json.dumps(cz, ensure_ascii=False)) if cz else "NULL", str(now + i), str(now + i)]) + ");")
        n += 1; nv += bool(vb); nc += bool(cz)
        level = 5 if learned == "1" else int(float(lvl or 0))
        day = last or (today if learned == "1" else "")
        if day:
            sql.append(f"INSERT INTO progress (set_id, card_id, level, last, first, updated) VALUES ('{SET}', {q(cid)}, {level}, {q(day)}, {q(day)}, {now});")
            np += 1
    open(out, "w", encoding="utf-8").write("\n".join(sql) + "\n")
    print(f"{n} words, {nv} with conjugation, {nc} with cloze, {np} with progress")


main()
