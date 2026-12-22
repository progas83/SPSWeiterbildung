// Word sets stored in D1: "mine" (added on the site) and "prof" (Fachwortschatz, imported from Notion).
// GET ?set= -> set JSON like public/sets/*.json, POST card {set, ...} (with id = update), DELETE ?id=.
import { cleanCard, json } from "../../lib/words.js";

const ID = /^[a-f0-9]{10}$/;
const SETS = { mine: "Мои слова", prof: "Профлексика" };
const setOf = (v) => (Object.hasOwn(SETS, v || "") ? v : "mine");
const row2card = (r) => ({
  id: r.id, w: r.w, art: r.art || "", pl: r.pl || "", ipa: r.ipa || "", g: r.g || "", t: r.t || "", ex: r.ex || "",
  ...(r.vb ? { vb: JSON.parse(r.vb) } : {}), ...(r.cz ? { cz: JSON.parse(r.cz) } : {}), created: r.created,
});

export async function onRequestGet({ request, env }) {
  const set = setOf(new URL(request.url).searchParams.get("set"));
  const { results } = await env.DB.prepare("SELECT * FROM words WHERE set_id = ? ORDER BY created").bind(set).all();
  const cards = results.map(row2card);
  return json({ id: set, title: SETS[set], count: cards.length, cards });
}

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "json" }, 400); }
  const c = cleanCard(b || {});
  if (!c) return json({ error: "Нужны слово и перевод" }, 400);
  const now = Date.now();
  let id = b.id;
  if (id && !ID.test(id)) return json({ error: "id" }, 400);
  const vals = [c.w, c.art, c.pl, c.ipa, c.g, c.t, c.ex, c.vb ? JSON.stringify(c.vb) : null, c.cz ? JSON.stringify(c.cz) : null];
  if (id) {
    const r = await env.DB.prepare("UPDATE words SET w=?, art=?, pl=?, ipa=?, g=?, t=?, ex=?, vb=?, cz=?, updated=? WHERE id=?")
      .bind(...vals, now, id).run();
    if (!r.meta.changes) return json({ error: "not found" }, 404);
  } else {
    id = [...crypto.getRandomValues(new Uint8Array(5))].map((x) => x.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT INTO words (id, set_id, w, art, pl, ipa, g, t, ex, vb, cz, created, updated) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, setOf(b.set), ...vals, now, now).run();
  }
  const row = await env.DB.prepare("SELECT * FROM words WHERE id = ?").bind(id).first();
  return json({ ok: true, card: row2card(row) });
}

export async function onRequestDelete({ request, env }) {
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!ID.test(id)) return json({ error: "id" }, 400);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM words WHERE id = ?").bind(id),
    env.DB.prepare("DELETE FROM progress WHERE set_id IN ('mine', 'prof') AND card_id = ?").bind(id),
  ]);
  return json({ ok: true });
}
