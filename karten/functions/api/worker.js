// Job queue for the PC worker (Codex CLI / Claude Code on Illia's computer).
// Auth: header "Authorization: Bearer <WORKER_TOKEN>" (Pages secret), no site cookie needed.
// GET ?engines=codex,claude -> {job: {id, engine, kind, system, prompt}} or {job: null}
// POST {id, text} or {id, error} -> stores the model answer and applies it (grade / new sentence)
import { json } from "../../lib/words.js";
import { SYSTEM, parseJSON, apply } from "../../lib/satz.js";

function authed(request, env) {
  const h = request.headers.get("authorization") || "";
  return !!env.WORKER_TOKEN && h === "Bearer " + env.WORKER_TOKEN;
}
// "PC online" mark: written at most once a minute to keep D1 writes low (free plan: 100k rows/day)
async function seen(env, engines) {
  const r = await env.DB.prepare("SELECT v FROM kv WHERE k = 'worker_seen'").first();
  if (r && Date.now() - JSON.parse(r.v).t < 60000) return;
  await env.DB.prepare("INSERT INTO kv (k, v) VALUES ('worker_seen', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v")
    .bind(JSON.stringify({ t: Date.now(), engines })).run();
}

export async function onRequestGet({ request, env }) {
  if (!authed(request, env)) return json({ error: "auth" }, 401);
  const engines = (new URL(request.url).searchParams.get("engines") || "codex,claude").split(",").filter((e) => ["codex", "claude"].includes(e));
  await seen(env, engines);
  if (!engines.length) return json({ job: null });
  const any = await env.DB.prepare("SELECT 1 FROM jobs WHERE status = 'pending' LIMIT 1").first();
  if (!any) return json({ job: null });
  const job = await env.DB.prepare(
    `UPDATE jobs SET status = 'taken', taken_at = ? WHERE id = (
       SELECT id FROM jobs WHERE status = 'pending' AND created > ? AND engine IN (${engines.map(() => "?").join(",")})
       ORDER BY created LIMIT 1) AND status = 'pending' RETURNING id, engine, kind, prompt`)
    .bind(Date.now(), Date.now() - 5 * 60000, ...engines).first();
  return json({ job: job ? { ...job, system: SYSTEM[job.kind] } : null });
}

export async function onRequestPost({ request, env }) {
  if (!authed(request, env)) return json({ error: "auth" }, 401);
  let b;
  try { b = await request.json(); } catch { return json({ error: "json" }, 400); }
  const j = await env.DB.prepare("SELECT * FROM jobs WHERE id = ?").bind(String(b.id || "")).first();
  if (!j || j.status !== "taken") return json({ error: "no such running job" }, 404);
  let res = b.error ? { error: String(b.error).slice(0, 300) } : await apply(env, j.kind, JSON.parse(j.payload), parseJSON(b.text), j.engine);
  await env.DB.prepare("UPDATE jobs SET status = ?, result = ?, error = ?, done_at = ? WHERE id = ?")
    .bind(res.error ? "error" : "done", res.error ? null : JSON.stringify(res), res.error || null, Date.now(), j.id).run();
  return json({ ok: !res.error, error: res.error || "" });
}
