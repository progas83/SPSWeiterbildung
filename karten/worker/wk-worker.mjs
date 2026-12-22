// Wortkarten PC worker: takes "Перевод" jobs from the site and answers them with
// Codex CLI (ChatGPT subscription) or Claude Code (Claude subscription) on this computer.
// Start:  node wk-worker.mjs        (config in worker.json next to this file, see README.md)
import { spawn } from "node:child_process";
import { readFileSync, mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const cfg = JSON.parse(readFileSync(join(here, "worker.json"), "utf8"));
const SITE = (cfg.site || "https://wortkarten-afx.pages.dev").replace(/\/$/, "");
const ENGINES = cfg.engines || ["codex", "claude"];
const TIMEOUT = (cfg.timeoutSec || 150) * 1000;
const auth = { authorization: "Bearer " + cfg.token };
const log = (...a) => console.log(new Date().toLocaleTimeString(), ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// Poll every 10 s when idle (≈ 8 600 requests/day, well inside Cloudflare's free 100 000),
// every 2 s for 3 minutes after a job, when the next one usually follows.
const IDLE = (cfg.idleSec || 10) * 1000, ACTIVE = 2000;
let lastJob = 0;

function run(cmd, args, input, outFile) {
  return new Promise((resolve, reject) => {
    const p = spawn(cmd, args, { shell: process.platform === "win32", windowsHide: true });
    let out = "", err = "";
    const t = setTimeout(() => { p.kill(); reject(new Error(cmd + ": timeout")); }, TIMEOUT);
    p.stdout.on("data", (d) => (out += d));
    p.stderr.on("data", (d) => (err += d));
    p.on("error", (e) => { clearTimeout(t); reject(e); });
    p.on("close", (code) => {
      clearTimeout(t);
      if (outFile) { try { out = readFileSync(outFile, "utf8"); } catch {} }
      code === 0 || out.trim() ? resolve(out) : reject(new Error(cmd + " exit " + code + ": " + err.slice(-300)));
    });
    p.stdin.end(input);
  });
}

async function answer(job) {
  const input = job.system + "\n\n" + job.prompt;
  if (job.engine === "codex") {
    const dir = mkdtempSync(join(tmpdir(), "wk-"));
    const outFile = join(dir, "last.txt");
    try {
      const args = ["exec", "--skip-git-repo-check", "--ephemeral", "-o", outFile];
      if (cfg.codexModel) args.push("-m", cfg.codexModel);
      args.push("-");
      return await run(cfg.codexCmd || "codex", args, input, outFile);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  }
  const args = ["-p", "--output-format", "text"];
  if (cfg.claudeModel) args.push("--model", cfg.claudeModel);
  return run(cfg.claudeCmd || "claude", args, input);
}

log("Wortkarten worker started:", SITE, "engines:", ENGINES.join(", "));
for (;;) {
  try {
    const r = await fetch(SITE + "/api/worker?engines=" + ENGINES.join(","), { headers: auth });
    if (r.status === 401) { log("Wrong token in worker.json"); await sleep(60000); continue; }
    const { job } = await r.json();
    if (!job) { await sleep(Date.now() - lastJob < 180000 ? ACTIVE : IDLE); continue; }
    lastJob = Date.now();
    log("job", job.id, job.engine, job.kind);
    let body;
    try { body = { id: job.id, text: await answer(job) }; } catch (e) { body = { id: job.id, error: String(e.message || e) }; log("error:", body.error); }
    const res = await fetch(SITE + "/api/worker", { method: "POST", headers: { ...auth, "content-type": "application/json" }, body: JSON.stringify(body) });
    log("done", job.id, JSON.stringify(await res.json()));
  } catch (e) { log("network:", e.message); await sleep(10000); }
}
