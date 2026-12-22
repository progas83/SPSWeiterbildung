// Sentence translation RU -> DE. Sentences are stored in D1 table `satz` and repeated
// until translated with 10/10, so new ones are generated only when nothing is due.
// POST {action:"next", set, level, today, words:["der Termin (встреча)", ...]}
//   -> {id, ru, de, words, tries, best, repeat, open, done}
// POST {action:"check", id, today, answer} -> {note, korrigiert, fehler[], alternative, kommentar, due, done}
import { aiJSON, json } from "../../lib/words.js";

const LEVELS = ["A2", "B1", "B2"];
const SET = /^[a-z0-9-]{1,40}$/, DAY = /^\d{4}-\d{2}-\d{2}$/, ID = /^[a-f0-9]{12}$/;
const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
// interval after a translation that is not yet perfect
const nextGap = (note, tries) => (note >= 8 ? 3 : 1) * Math.min(4, Math.max(1, tries - 1));
async function counts(db, set) {
  const r = await db.prepare("SELECT SUM(done = 0) AS open, SUM(done = 1) AS done FROM satz WHERE set_id = ?").bind(set).first();
  return { open: r.open || 0, done: r.done || 0 };
}
const str = (v, n) => String(v ?? "").trim().slice(0, n);
const TOPICS = ["Arbeit als SPS-Techniker in einer Fabrik", "Weiterbildungskurs und Prüfung", "Werkstatt und Wartung",
  "Einkaufen und Behörden", "Wohnung und Nachbarn", "Freizeit und Familie", "Arzt und Gesundheit", "Verkehr und Bahn",
  "Gespräch mit Kollegen", "Telefonat oder E-Mail"];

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
    const level = LEVELS.includes(b.level) ? b.level : "B1";
    const words = (Array.isArray(b.words) ? b.words : []).map((w) => str(w, 120)).filter(Boolean).slice(0, 3);
    const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
    const prompt = `Erstelle EINEN russischen Satz zum Übersetzen ins Deutsche für einen Lernenden auf Niveau ${level}, der in Deutschland lebt und als SPS-Techniker arbeitet.
Thema: ${topic}. 8–18 Wörter.
Der Satz MUSS sinnvoll, logisch und praktisch nützlich sein: etwas, das man im echten Leben genau so sagen oder schreiben würde (am Arbeitsplatz, beim Arzt, beim Amt, mit Nachbarn, am Telefon usw.). Keine absurden, künstlichen oder zusammenhanglosen Kombinationen, keine Lehrbuch-Floskeln. Ein Satz = EIN zusammenhängender Gedanke; verknüpfe keine zwei voneinander unabhängigen Ereignisse mit "und"/"aber".
${words.length ? "Benutze in der deutschen Übersetzung diese Wörter, aber NUR wenn sie natürlich in eine realistische Situation passen; ein unpassendes Wort lieber weglassen (Bedeutung in Klammern): " + words.join("; ") + "." : ""}
Antworte NUR mit JSON: {"situation": "kurz: wer sagt das wem und wann (Deutsch)", "ru": "russischer Satz", "de": "eine korrekte, natürliche deutsche Musterübersetzung", "woerter": ["tatsächlich benutzte Zielwörter"]}`;
    const r = await aiJSON(env, "Du bist Deutschlehrer für russischsprachige Erwachsene. Antworte nur mit JSON.", prompt, 1200);
    if (r.error || !r.data.ru || !/[\u0400-\u04FF]/.test(r.data.ru)) return json({ error: r.error || "bad answer" }, 502);
    const item = { ru: str(r.data.ru, 400), de: str(r.data.de, 400), words: (Array.isArray(r.data.woerter) ? r.data.woerter : []).map((w) => str(w, 60)).slice(0, 5) };
    const id = [...crypto.getRandomValues(new Uint8Array(6))].map((x) => x.toString(16).padStart(2, "0")).join("");
    await env.DB.prepare("INSERT INTO satz (id, set_id, level, ru, de, words, created, due) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
      .bind(id, set, level, item.ru, item.de, JSON.stringify(item.words), Date.now(), today).run();
    return json({ id, ...item, tries: 0, best: null, repeat: false, ...(await counts(env.DB, set)) });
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
