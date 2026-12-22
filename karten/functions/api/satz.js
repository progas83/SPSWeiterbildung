// Sentence translation RU -> DE. Sentences come from the example sentences of the cards, are
// translated into Russian once, stored in D1 table `satz` and repeated until translated with 10/10.
// POST {action:"next", set, today, cands:[{de, w}, ...], fresh?, skip?}
//   -> {id, ru, de, words, tries, best, repeat, open, done}
// POST {action:"check", id, today, answer} -> {note, korrigiert, fehler[], alternative, kommentar, due, done}
import { aiJSON, json } from "../../lib/words.js";

const SET = /^[a-z0-9-]{1,40}$/, DAY = /^\d{4}-\d{2}-\d{2}$/, ID = /^[a-f0-9]{12}$/;
const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
// interval after a translation that is not yet perfect
const nextGap = (note, tries) => (note >= 8 ? 3 : 1) * Math.min(4, Math.max(1, tries - 1));
async function counts(db, set) {
  const r = await db.prepare("SELECT SUM(done = 0) AS open, SUM(done = 1) AS done FROM satz WHERE set_id = ?").bind(set).first();
  return { open: r.open || 0, done: r.done || 0 };
}
const str = (v, n) => String(v ?? "").trim().slice(0, n);
export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "json" }, 400); }
  const today = DAY.test(b.today || "") ? b.today : new Date().toISOString().slice(0, 10);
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
    // New sentence: a ready example sentence from the cards (natural German, written for the word),
    // translated once into Russian and stored. The model never composes sentences itself.
    const cands = (Array.isArray(b.cands) ? b.cands : []).slice(0, 12)
      .map((c) => ({ de: str(c && c.de, 300), w: str(c && c.w, 120) })).filter((c) => c.de.split(/\s+/).length >= 4);
    if (!cands.length) return json({ error: "no sentences" }, 404);
    const { results: seen } = await env.DB.prepare(
      `SELECT de FROM satz WHERE set_id = ? AND de IN (${cands.map(() => "?").join(",")})`).bind(set, ...cands.map((c) => c.de)).all();
    const pick = cands.find((c) => !seen.some((x) => x.de === c.de));
    if (!pick) return json({ error: "all used" }, 409);
    const r = await aiJSON(env, "Du bist ein professioneller Übersetzer Deutsch → Russisch. Antworte nur mit JSON.",
`Übersetze diesen deutschen Satz ins Russische: natürlich, wie ein Muttersprachler es sagen würde, inhaltlich genau, ohne Zusätze.
Satz: "${pick.de}"
Antworte NUR mit JSON: {"ru": "russische Übersetzung"}`, 800);
    const ru = r.data && str(r.data.ru, 400);
    if (r.error || !ru || !/[\u0400-\u04FF]/.test(ru) || /[A-Za-zÄÖÜäöüß]{3,}/.test(ru.replace(/\b(SPS|PDF|USB|LED|CPU|HMI|IT|GmbH|E-Mail|WLAN)\b/g, "")))
      return json({ error: r.error || "bad translation" }, 502);
    const id = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, "0")).join("");
    const words = pick.w ? [pick.w] : [];
    await env.DB.prepare("INSERT INTO satz (id, set_id, level, ru, de, words, created, due) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, set, "card", ru, pick.de, JSON.stringify(words), Date.now(), today).run();
    return json({ id, ru, de: pick.de, words, tries: 0, best: null, repeat: false, ...(await counts(env.DB, set)) });
  }
  if (b.action === "check") {
    if (!ID.test(b.id || "")) return json({ error: "id" }, 400);
    const row = await env.DB.prepare("SELECT * FROM satz WHERE id = ?").bind(b.id).first();
    if (!row) return json({ error: "not found" }, 404);
    const ru = row.ru, de = row.de || "", ans = str(b.answer, 600);
    if (!ans) return json({ error: "empty" }, 400);
    const prompt = `Bewerte die Übersetzung eines russischsprachigen Lernenden.
Russischer Originalsatz: "${ru}"
Musterübersetzung (nur Orientierung, andere korrekte Varianten sind gleichwertig): "${de}"
Antwort des Lernenden: "${ans}"
Prüfe Grammatik (Kasus, Artikel, Verbstellung, Konjugation, Präpositionen), Rechtschreibung (inkl. Groß-/Kleinschreibung, Umlaute, ß) und ob die Bedeutung stimmt. Satzzeichen am Ende ignorieren.
Note 0–10: 10 = fehlerfrei und natürlich; −1 pro kleinem Fehler (Tippfehler, Groß-/Kleinschreibung), −2 pro Grammatikfehler, −3 bei Bedeutungsfehler oder fehlendem Satzteil; nicht unter 0.
Prüfe ZUERST die Bedeutung: Fehlt ein Satzteil des Originals oder ist etwas falsch übersetzt, ist das ein Bedeutungsfehler (−3 je Teil) und gehört mit in "fehler". Übersetzt die Antwort einen ganz anderen Satz, ist die Note höchstens 1.
Liste jeden Fehler einzeln. Erklärungen und Kommentar IMMER auf Russisch (kyrillisch), auch wenn alles richtig ist.
Antworte NUR mit JSON: {"note": Zahl, "korrigiert": "die Antwort des Lernenden mit minimalen Korrekturen", "fehler": [{"falsch": "...", "richtig": "...", "erklaerung": "kurze Erklärung auf Russisch"}], "alternative": "eine natürliche Musterlösung", "kommentar": "1 Satz Lob oder Hinweis auf Russisch"}`;
    const r = await aiJSON(env, "Du bist ein strenger, aber freundlicher Deutschlehrer. Antworte nur mit JSON.", prompt, 2500);
    if (r.error) return json({ error: r.error }, 502);
    const d = r.data;
    const fehler = (Array.isArray(d.fehler) ? d.fehler : []).slice(0, 12)
      .map((f) => ({ falsch: str(f.falsch, 200), richtig: str(f.richtig, 200), erklaerung: str(f.erklaerung, 400) }))
      .filter((f) => f.falsch || f.richtig);
    let note = Math.max(0, Math.min(10, Math.round(Number(d.note))));
    if (!Number.isFinite(note)) note = 0;
    const tries = row.tries + 1, done = note === 10 ? 1 : 0;
    const due = done ? today : addDays(today, nextGap(note, tries));
    await env.DB.prepare("UPDATE satz SET tries = ?, best = max(coalesce(best, 0), ?), last_note = ?, last = ?, due = ?, done = ? WHERE id = ?")
      .bind(tries, note, note, today, due, done, row.id).run();
    return json({ due, done: !!done, tries, note, korrigiert: str(d.korrigiert, 600), fehler, alternative: str(d.alternative, 600), kommentar: str(d.kommentar, 400) });
  }
  return json({ error: "action" }, 400);
}
