// Learning progress in Cloudflare D1 (binding "DB"). One row per card and set.
// l = level 0–5, d = last review (YYYY-MM-DD), f = first review, u = client timestamp (ms).
const json = (data, status = 200) => new Response(JSON.stringify(data), {status, headers: {"content-type": "application/json"}});
const SET = /^[a-z0-9-]{1,40}$/, ID = /^[a-f0-9]{6,20}$/, DAY = /^\d{4}-\d{2}-\d{2}$/;

export async function onRequestGet({request, env}) {
  const set = new URL(request.url).searchParams.get("set") || "";
  if (!SET.test(set)) return json({error: "set"}, 400);
  const {results} = await env.DB.prepare(
    "SELECT card_id AS id, level AS l, last AS d, first AS f, updated AS u FROM progress WHERE set_id = ?").bind(set).all();
  return json({items: results});
}

export async function onRequestPost({request, env}) {
  let body;
  try { body = await request.json(); } catch { return json({error: "json"}, 400); }
  const set = body && body.set, items = Array.isArray(body && body.items) ? body.items.slice(0, 500) : [];
  if (!SET.test(set || "")) return json({error: "set"}, 400);
  const stmt = env.DB.prepare(
    `INSERT INTO progress (set_id, card_id, level, last, first, updated) VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(set_id, card_id) DO UPDATE SET level = excluded.level, last = excluded.last,
       first = COALESCE(progress.first, excluded.first), updated = excluded.updated
     WHERE excluded.updated > progress.updated`);
  const batch = [];
  for (const x of items) {
    const l = Number(x.l), u = Number(x.u);
    if (!ID.test(x.id || "") || !(l >= 0 && l <= 5) || !DAY.test(x.d || "") || !Number.isFinite(u)) continue;
    batch.push(stmt.bind(set, x.id, Math.round(l), x.d, DAY.test(x.f || "") ? x.f : x.d, Math.round(u)));
  }
  if (batch.length) await env.DB.batch(batch);
  return json({ok: true, saved: batch.length});
}
