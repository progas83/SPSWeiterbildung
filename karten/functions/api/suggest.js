// POST {w} -> grammar (article, plural, conjugation) from D1/rules + translation/example from Workers AI.
import { analyse, aiFill, json } from "../../lib/words.js";

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "json" }, 400); }
  const w = String((b && b.w) || "").trim().slice(0, 120);
  if (!w) return json({ error: "empty" }, 400);
  const a = await analyse(env.DB, w);
  const dup = await env.DB.prepare("SELECT id, t, set_id FROM words WHERE lower(w) = lower(?) AND coalesce(art,'') = ?")
    .bind(a.w, a.art).first();
  const ai = b.noai ? { error: "skipped" } : await aiFill(env, a, /^@cf\/[\w.\/-]+$/.test(b.model || "") ? b.model : null);
  return json({ ...a, t: ai.t || "", ex: ai.ex || "", cz: ai.cz || null, ai: !ai.error, aiError: ai.error || "", model: ai.model || "", dup });
}
