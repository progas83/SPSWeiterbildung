# Wortkarten

Карточки для повседневной лексики: статический сайт на Cloudflare Pages, прогресс в Cloudflare D1.
При использовании карточек Claude не участвует, токены не тратятся.

- `public/index.html` — сайт (карточки, интервальное повторение 0→1д, 1→3, 2→7, 3→14, 4→30, 5→60, спряжение глаголов).
- `public/sets/*.json` — наборы слов, один набор = один импортированный файл = одна вкладка. `index.json` — список вкладок.
- `functions/api/satz.js` — упражнение «Перевод» RU → DE: предложения берутся из примеров карточек (ИИ их не сочиняет, только один раз переводит на русский), хранятся в D1 `satz` и повторяются, пока перевод не получит 10/10; проверка и оценка 0–10 через Workers AI.
- `functions/` — Pages Functions: пароль (`_middleware.js`, `api/login.js`) и прогресс (`api/progress.js`, D1 binding `DB`).
- `schema.sql` — таблицы прогресса, своих слов и словаря существительных.
- `tools/import_notion_tsv.py` — разовый перенос профлексики из Notion (набор `prof` в D1 `words` + прогресс).
- `tools/import_docx.py` + `tools/conjugate.py` — одноразовый импорт .docx в набор (артикль и Plural из списка german-nouns, CC BY-SA 4.0, Wiktionary).

## Новые слова прямо на сайте

Вкладка «＋ Новое слово» (`#neu`): артикль и Plural из таблицы D1 `nouns` (german-nouns),
спряжение по правилам (`lib/conjugate.js`, порт `tools/conjugate.py`, держать в синхроне),
перевод, пример и предложение для «Вставь слово» от Workers AI (binding `AI`, модели в `lib/words.js`).
Слова хранятся в D1 `words` и показываются как набор «Мои слова» (`/api/words`).
Таблица `nouns` заливается так: `python3 -I tools/nouns_sql.py nouns.csv /tmp/nouns.sql && npx wrangler d1 execute wortkarten --remote --file /tmp/nouns.sql`.

## Новый файл со словами

```
python3 -I tools/import_docx.py НОВЫЙ.docx alltag-2 "Повседневная 2" path/to/german_nouns/nouns.csv public/sets
npx wrangler pages deploy --branch main
```

## Развёртывание

D1 `wortkarten` (WEUR), Pages-проект `wortkarten`. Секрет `PASSWORD` задаётся через
`wrangler pages secret put PASSWORD --project-name wortkarten`.
