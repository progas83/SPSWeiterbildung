#!/usr/bin/env python3
"""Merge fill-in-the-blank sentences (TSV) into a card set.

Usage: python3 -I add_cloze.py public/sets/alltag-1.json tools/cloze/alltag-1.tsv
TSV columns: card id, sentence with ___, hidden word, accepted alternatives (comma separated).
"""
import json
import sys

set_path, tsv_path = sys.argv[1:3]
with open(set_path, encoding="utf-8") as f:
    data = json.load(f)
by_id = {c["id"]: c for c in data["cards"]}
n, bad = 0, []
with open(tsv_path, encoding="utf-8") as f:
    for line in f:
        if not line.strip() or line.startswith("#"):
            continue
        parts = line.rstrip("\n").split("\t") + [""] * 4
        cid, s, a, alt = parts[:4]
        if cid not in by_id or s.count("___") != 1 or not a:
            bad.append(line.strip())
            continue
        by_id[cid]["cz"] = {"s": s, "a": a, "alt": [x.strip() for x in alt.split(",") if x.strip()]}
        n += 1
with open(set_path, "w", encoding="utf-8") as f:
    json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
print(n, "sentences merged;", len(bad), "rejected", file=sys.stderr)
for b in bad:
    print("  rejected:", b, file=sys.stderr)
