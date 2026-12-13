"""Build SQL for the D1 `nouns` table (lemma, article, plural) from german-nouns nouns.csv.

  python3 -I tools/nouns_sql.py path/to/german_nouns/nouns.csv /tmp/nouns.sql
  npx wrangler d1 execute wortkarten --remote --file /tmp/nouns.sql
"""
import csv
import sys

src, out = sys.argv[1:3]
rows = {}
with open(src, encoding="utf-8") as f:
    for r in csv.DictReader(f):
        if "Substantiv" not in (r.get("pos") or ""):
            continue
        lemma = r["lemma"]
        if lemma in rows or not lemma[:1].isupper() or len(lemma) > 60:
            continue
        g = (r.get("genus") or r.get("genus 1") or "").strip()
        art = {"m": "der", "f": "die", "n": "das"}.get(g, "")
        pl = (r.get("nominativ plural") or r.get("nominativ plural 1") or "").strip()
        if art or pl:
            rows[lemma] = (art, pl)


def q(s):
    return "'" + s.replace("'", "''") + "'"


items = list(rows.items())
with open(out, "w", encoding="utf-8") as o:
    o.write("DROP TABLE IF EXISTS nouns;\nCREATE TABLE nouns(lemma TEXT PRIMARY KEY, art TEXT, pl TEXT) WITHOUT ROWID;\n")
    for i in range(0, len(items), 500):
        o.write("INSERT INTO nouns VALUES " + ",".join(f"({q(l)},{q(a)},{q(p)})" for l, (a, p) in items[i:i + 500]) + ";\n")
print(len(items), "nouns")
