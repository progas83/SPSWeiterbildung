#!/usr/bin/env python3
"""One-time import of a vocabulary .docx into a card set (JSON).

Usage:
  python3 -I import_docx.py SOURCE.docx SET_ID "Title" NOUNS_CSV OUT_DIR

Each non-empty line of the document is expected to look like
  <German> – [IPA] – <Russian>            (separators: " - ", " – ", " — ")
optionally with principal parts between German and Russian:
  aufwachsen – wuchs auf – ist aufgewachsen — расти

Output card fields (same rules as the Notion "Wortschatz" cards):
  id    stable hash of the German text
  w     German front text WITHOUT the article
  art   der/die/das for nouns, else ""
  pl    plural for nouns (from the Wiktionary-based german-nouns list), else ""
  ipa   pronunciation as written in the source
  g     grammar notes in German: cases, prepositions, principal parts
  t     translation, Russian only
  ex    German example(s) found in the source line, else ""
  vb    conjugation table for the head verb (see conjugate.py), or absent
"""
import csv
import hashlib
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import docx  # noqa: E402
from conjugate import conjugate_phrase  # noqa: E402

SEP = re.compile(r"\s+[–—-]\s+")
CYR = re.compile(r"[А-Яа-яЁё]")
LAT = re.compile(r"[A-Za-zÄÖÜäöüß]")
GRAM_WORDS = r"(Akk\.?|Akkusativ|Dat\.?|Dativ|Gen\.?|Genitiv|Infinitiv|Nom\.?|Nominativ)"


def load_nouns(path):
    nouns = {}
    with open(path, encoding="utf-8") as f:
        for row in csv.DictReader(f):
            if "Substantiv" not in (row.get("pos") or ""):
                continue
            lemma = row["lemma"]
            if lemma in nouns:
                continue
            g = (row.get("genus") or row.get("genus 1") or "").strip()
            art = {"m": "der", "f": "die", "n": "das"}.get(g, "")
            pl = (row.get("nominativ plural") or row.get("nominativ plural 1") or "").strip()
            nouns[lemma] = (art, pl)
    return nouns


def split_ru(ru):
    """Move German fragments out of the Russian translation."""
    gram, ex = [], []

    def take(m):
        inner = m.group(1).strip()
        if not LAT.search(inner):
            il = inner.lower()
            if re.match(r"(не)?отделяем|возвратн|сравнительн", il):
                for k, v in (("неотделяем", "untrennbar"), ("отделяем", "trennbar"), ("возвратн", "reflexiv")):
                    if il.startswith(k):
                        if v not in gram:
                            gram.append(v)
                        break
                return ""
            return m.group(0)
        if CYR.search(inner) or re.search(GRAM_WORDS, inner) or "+" in inner \
                or re.search(r"\b(hat|ist)\s+\w+", inner):
            gram.append(inner)
        else:
            ex.append(inner)
        return ""

    ru = re.sub(r"\(([^()]*)\)", take, ru)
    # "...; Ich sehe mir eine Serie an. — Я смотрю сериал."
    parts = [p.strip() for p in re.split(r";\s*", ru)]
    keep = []
    for p in parts:
        lead = re.split(r"\s+[–—-]\s+", p)[0]
        if p and LAT.search(lead[:3]) and not CYR.search(lead):
            if re.search(GRAM_WORDS, p) or "+" in p or re.search(r"\b(hat|ist)\s+\w+", p):
                gram.append(p)
            else:
                ex.append(p)
        else:
            keep.append(p)
    NOTES = {"отделяемый": "trennbar", "неотделяемый": "untrennbar", "возвратный": "reflexiv"}
    kept = []
    for x in keep:
        xl = x.lower()
        if re.match(r"(не)?отделяем|возвратн|устойчив|глагольн|пассив|формальн|разговорн", xl):
            for k, v in NOTES.items():
                if xl.startswith(k) and v not in gram:
                    gram.append(v)
            continue
        kept.append(x)
    keep = kept
    ru = "; ".join(x for x in keep if x)
    ru = re.sub(r"\s*\[[^\]]*\]", "", ru)
    ru = re.sub(r"\s{2,}", " ", ru).strip(" ;,—–-.")
    ru = re.sub(r"\.;", ";", ru)
    return ru, gram, ex


def parse_line(line):
    line = line.strip().lstrip("•·*").strip()
    if not line or not CYR.search(line):
        return None
    segs = SEP.split(line)
    if len(segs) < 2:
        return None
    de = segs[0].strip()
    if CYR.search(de):
        return None
    ipa, gram, ru_parts = "", [], []
    for s in segs[1:]:
        s = s.strip()
        if ru_parts or CYR.search(s):
            ru_parts.append(s)
        elif s.startswith("[") or s.startswith("/"):
            ipa = (ipa + " " + s).strip()
        elif s:
            gram.append(s)
    ru = " – ".join(ru_parts)
    # Russian translation followed by a German example: "сделать паузу — Ich lege ..."
    ru, g2, ex = split_ru(ru)
    gram += g2
    # grammar in parentheses inside the German part: "wahrnehmen (nimmt wahr, nahm wahr, hat wahrgenommen)"
    head = de
    mi = re.search(r"\s*\[([^\]]+)\]\s*$", head)
    if mi:  # "festlegen [ˈfɛstˌleːɡn̩] – …": IPA written without separator
        ipa = ipa or mi.group(1)
        head = head[: mi.start()].rstrip()
    m = re.search(r"\s*\(([^()]*)\)\s*$", head)
    while m:
        gram.insert(0, m.group(1).strip())
        head = head[: m.start()].rstrip()
        m = re.search(r"\s*\(([^()]*)\)\s*$", head)
    m = re.search(r"\s+(\+\s*(Dat\.?|Dativ|Akk\.?|Akkusativ|Gen\.?|Genitiv))\s*$", head)
    if m:
        gram.insert(0, m.group(1))
        head = head[: m.start()].rstrip()
    if len(gram) == 2 and all(re.fullmatch(r"[\wÄÖÜäöüß ]+", x) for x in gram) and len(segs) >= 4:
        # principal parts written as separate segments: "wuchs auf – ist aufgewachsen"
        gram = [", ".join(gram)]
    return {"de": de, "head": head, "ipa": ipa.strip("[]/ ").strip(), "gram": gram, "ru": ru, "ex": ex}


def noun_info(head, nouns):
    m = re.fullmatch(r"(der|die|das)\s+(.+)", head)
    if not m:
        return None
    rest = m.group(2)
    words = rest.split()
    if not words or not words[-1][:1].isupper() or len(words) > 3:
        return None
    if any(w[:1].islower() and not re.fullmatch(r"[a-zäöüß]+e[nrsm]?", w) for w in words[:-1]):
        return None  # looks like a phrase, not "adjective + noun"
    noun = words[-1]
    art_db, pl = nouns.get(noun, ("", ""))
    if not pl:
        for i in range(2, len(noun) - 2):
            tail = noun[i:].capitalize()
            if tail in nouns and nouns[tail][1] and len(tail) >= 4:
                pl = noun[:i] + nouns[tail][1].lower()
                break
    pl_full = ""
    if pl and pl not in ("—", "-") and pl != noun:
        adjs = [w + "n" if w.endswith("e") else w for w in words[:-1]]
        pl_full = " ".join(["die"] + adjs + [pl])
    return {"art": m.group(1), "w": rest, "pl": pl_full}


def main():
    src, set_id, title, nouns_csv, out_dir = sys.argv[1:6]
    nouns = load_nouns(nouns_csv)
    d = docx.Document(src)
    cards, by_de, skipped = [], {}, []
    lines = []
    for p in d.paragraphs:
        # a few source lines have two entries glued together: "…?belanglos – [..] – …"
        lines += re.sub(r"([?.!])([a-zäöüß]{3,}\s+[–—-]\s+\[)", r"\1\n\2", p.text).split("\n")
    for text in lines:
        text = text.strip()
        if not text:
            continue
        r = parse_line(text)
        if not r or not r["ru"]:
            skipped.append(text)
            continue
        key = r["de"].lower()
        if key in by_de:
            c = by_de[key]
            if r["ru"] not in c["t"]:
                c["t"] += "; " + r["ru"]
            continue
        cid = hashlib.sha1(r["de"].encode("utf-8")).hexdigest()[:10]
        c = {"id": cid, "w": r["head"], "art": "", "pl": "", "ipa": r["ipa"],
             "g": "; ".join(r["gram"]), "t": r["ru"], "ex": " · ".join(r["ex"])}
        n = noun_info(r["head"], nouns)
        if n:
            c.update(art=n["art"], w=n["w"], pl=n["pl"])
        else:
            vb = conjugate_phrase(r["head"], r["gram"], r["ipa"])
            if vb:
                c["vb"] = vb
        by_de[key] = c
        cards.append(c)
    os.makedirs(out_dir, exist_ok=True)
    out = {"id": set_id, "title": title, "source": os.path.basename(src), "count": len(cards), "cards": cards}
    with open(os.path.join(out_dir, set_id + ".json"), "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    idx_path = os.path.join(out_dir, "index.json")
    idx = []
    if os.path.exists(idx_path):
        with open(idx_path, encoding="utf-8") as f:
            idx = [s for s in json.load(f) if s["id"] != set_id]
    idx.append({"id": set_id, "title": title, "count": len(cards)})
    with open(idx_path, "w", encoding="utf-8") as f:
        json.dump(idx, f, ensure_ascii=False, indent=1)
    print(f"{len(cards)} cards, {sum(1 for c in cards if c.get('vb'))} with conjugation, "
          f"{sum(1 for c in cards if c['art'])} nouns, {len(skipped)} lines skipped", file=sys.stderr)
    for s in skipped:
        print("  skipped:", s, file=sys.stderr)


if __name__ == "__main__":
    main()
