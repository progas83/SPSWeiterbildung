# Wortkarten

Карточки для повседневной лексики: статический сайт на Cloudflare Pages, прогресс в Cloudflare D1.
При использовании карточек Claude не участвует, токены не тратятся.

- `public/index.html` — сайт (карточки, интервальное повторение 0→1д, 1→3, 2→7, 3→14, 4→30, 5→60, спряжение глаголов).
- `public/sets/*.json` — наборы слов, один набор = один импортированный файл = одна вкладка. `index.json` — список вкладок.
- `functions/` — Pages Functions: пароль (`_middleware.js`, `api/login.js`) и прогресс (`api/progress.js`, D1 binding `DB`).
- `schema.sql` — таблица прогресса.
- `tools/import_docx.py` + `tools/conjugate.py` — одноразовый импорт .docx в набор (артикль и Plural из списка german-nouns, CC BY-SA 4.0, Wiktionary).

## Новый файл со словами

```
python3 -I tools/import_docx.py НОВЫЙ.docx alltag-2 "Повседневная 2" path/to/german_nouns/nouns.csv public/sets
npx wrangler pages deploy --branch main
```

## Развёртывание

D1 `wortkarten` (WEUR), Pages-проект `wortkarten`. Секрет `PASSWORD` задаётся через
`wrangler pages secret put PASSWORD --project-name wortkarten`.
