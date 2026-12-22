// Sentence translation RU -> DE. Sentences (B2/C1) are composed by the chosen model once,
// stored in D1 table `satz` and repeated until translated with 10/10.
// The model is chosen per request: "cloudflare" (Workers AI, answers at once) or "codex" / "claude"
// (job in D1 table `jobs`, answered by the worker on Illia's PC, see worker/README.md).
// POST {action:"next", set, today, level, words:["der Termin (встреча)"], fresh?, skip?, engine}
// POST {action:"check", id, today, answer, engine}
//   -> result, or {job, engine} for PC engines; then poll {action:"job", job}
// POST {action:"fallback", job} -> run a job that no PC picked up on Workers AI
// POST {action:"status"} -> when the PC worker was last seen
import { json } from "../../lib/words.js";
import { str, newId, counts, runCloudflare, promptFor } from "../../lib/satz.js";

const SET = /^[a-z0-9-]{1,40}$/, DAY = /^\d{4}-\d{2}-\d{2}$/, ID = /^[a-f0-9]{12}$/, JOB = /^[a-f0-9]{16}$/;
const PC = ["codex", "claude"];

async function enqueue(env, engine, kind, payload) {
  const prompt = await promptFor(env, kind, payload);
  if (!prompt) return json({ error: "not found" }, 404);
  const job = newId(8);
  await env.DB.prepare("INSERT INTO jobs (id, engine, kind, payload, prompt, status, created) VALUES (?, ?, ?, ?, ?, 'pending', ?)")
    .bind(job, engine, kind, JSON.stringify(payload), prompt, Date.now()).run();
  return json({ job, engine });
}
async function run(env, engine, kind, payload) {
  if (PC.includes(engine)) return enqueue(env, engine, kind, payload);
  const r = await runCloudflare(env, kind, payload);
  return json(r, r.error ? 502 : 200);
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "json" }, 400); }
  const today = DAY.test(b.today || "") ? b.today : new Date().toISOString().slice(0, 10);
  const engine = PC.includes(b.engine) ? b.engine : "cloudflare";

  if (b.action === "next") {
    const set = SET.test(b.set || "") ? b.set : "";
    if (!set) return json({ error: "set" }, 400);
    if (!b.fresh) {
      const old = await env.DB.prepare(
        "SELECT * FROM satz WHERE set_id = ? AND done = 0 AND due <= ? AND id != ? ORDER BY due, created LIMIT 1")
        .bind(set, today, String(b.skip || "")).first();
      if (old) return json({ id: old.id, ru: old.ru, de: old.de, words: JSON.parse(old.words || "[]"), tries: old.tries,
        best: old.best, repeat: true, ...(await counts(env.DB, set)) });
    }
    // New sentence composed by the model (level B2 or C1), optionally with one word of the set.
    const level = ["B2", "C1"].includes(b.level) ? b.level : "C1";
    const words = (Array.isArray(b.words) ? b.words : []).map((w) => str(w, 120)).filter(Boolean).slice(0, 1);
    return run(env, engine, "generate", { set, today, level, words });
  }
  if (b.action === "check") {
    if (!ID.test(b.id || "")) return json({ error: "id" }, 400);
    const answer = str(b.answer, 600);
    if (!answer) return json({ error: "empty" }, 400);
    return run(env, engine, "check", { id: b.id, today, answer });
  }
  if (b.action === "job" || b.action === "fallback") {
    if (!JOB.test(b.job || "")) return json({ error: "job" }, 400);
    const j = await env.DB.prepare("SELECT * FROM jobs WHERE id = ?").bind(b.job).first();
    if (!j) return json({ error: "not found" }, 404);
    if (b.action === "job") return json({ status: j.status, engine: j.engine, result: j.result ? JSON.parse(j.result) : null, error: j.error || "" });
    // nobody took it (PC off): cancel and answer with Workers AI instead
    const r = await env.DB.prepare("UPDATE jobs SET status = 'cancelled', done_at = ? WHERE id = ? AND status = 'pending'").bind(Date.now(), j.id).run();
    if (!r.meta.changes) return json({ status: j.status });
    const res = await runCloudflare(env, j.kind, JSON.parse(j.payload));
    return json({ status: "done", engine: "cloudflare", result: res.error ? null : res, error: res.error || "" });
  }
  if (b.action === "status") {
    const r = await env.DB.prepare("SELECT v FROM kv WHERE k = 'worker_seen'").first();
    const seen = r ? JSON.parse(r.v) : null;
    return json({ worker: seen, online: !!seen && Date.now() - seen.t < 150000 });
  }
  return json({ error: "action" }, 400);
}
