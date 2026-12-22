# Wortkarten PC worker (Codex / Claude)

The «Перевод» exercise can use Codex (ChatGPT subscription) or Claude (Claude subscription) instead of
Cloudflare Workers AI. Both only run as command line tools on the PC, so this small script takes the jobs
from the site and answers them. When the PC is off, the site falls back to Cloudflare after 25 seconds. The worker polls every 10 s when idle (2 s for 3 min after a job), the "online" mark is written at most once a minute.

Requirements: Node.js 18+, and `codex` (Codex CLI, logged in with ChatGPT) and/or `claude` (Claude Code) on PATH.

1. Put `wk-worker.mjs` and `worker.json` into one folder, e.g. `C:\Wortkarten\`.
2. `worker.json`:
   ```json
   { "site": "https://wortkarten-afx.pages.dev", "token": "<WORKER_TOKEN>", "engines": ["codex", "claude"] }
   ```
   Optional: `"codexModel"`, `"claudeModel"`, `"timeoutSec"`, `"codexCmd"`, `"claudeCmd"`.
3. Start: `node C:\Wortkarten\wk-worker.mjs` (keep the window open). Autostart: a shortcut to
   `start-worker.cmd` in `shell:startup`.

The token is the Pages secret `WORKER_TOKEN` (`wrangler pages secret put WORKER_TOKEN --project-name wortkarten`).
Never commit `worker.json`.
