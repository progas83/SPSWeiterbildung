// Sentence exercise RU -> DE: prompts and how a model answer is applied.
// The answer can come from Workers AI (on the site) or from Codex / Claude on Illia's PC (job queue).
import { aiJSON } from "./words.js";

export const str = (v, n) => String(v ?? "").trim().slice(0, n);
export const newId = (bytes = 6) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((x) => x.toString(16).padStart(2, "0")).join("");
const addDays = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
// interval after a translation that is not yet perfect
const nextGap = (note, tries) => (note >= 8 ? 3 : 1) * Math.min(4, Math.max(1, tries - 1));

export async function counts(db, set) {
  const r = await db.prepare("SELECT SUM(done = 0) AS open, SUM(done = 1) AS done FROM satz WHERE set_id = ?").bind(set).first();
  return { open: r.open || 0, done: r.done || 0 };
}

export const SYSTEM = {
  generate: "Du bist Deutschlehrer für russischsprachige Erwachsene auf Niveau B2–C1. Antworte nur mit JSON.",
  translate: "Du bist ein professioneller Übersetzer Deutsch → Russisch. Antworte nur mit JSON.",
  check: "Du bist ein strenger, aber freundlicher Deutschlehrer. Antworte nur mit JSON.",
};

const TOPICS = ["Arbeit als SPS-Techniker in einer Fabrik", "Weiterbildungskurs und Prüfung", "Instandhaltung und Störungssuche",
  "Behörden, Verträge und Versicherungen", "Wohnung, Vermieter und Nachbarn", "Gesundheit und Arztbesuch",
  "Besprechung mit Kollegen oder Vorgesetzten", "Bewerbung und Vorstellungsgespräch", "Bahn, Auto und Reisen",
  "Nachrichten, Gesellschaft und Wirtschaft", "Familie und Freizeit", "Telefonat oder E-Mail mit einer Firma"];
export function generatePrompt(level, words) {
  const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
  return `Erstelle EINEN russischen Satz zum Übersetzen ins Deutsche für einen Lernenden auf Niveau ${level}, der in Deutschland lebt und als SPS-Techniker arbeitet.
Thema: ${topic}. 12–25 Wörter.
Niveau ${level}: anspruchsvolle, aber natürliche Struktur, z. B. Nebensätze, Passiv, Konjunktiv II, Partizipialattribute, Nominalisierungen, feste Verbindungen mit Präpositionen; gehobener, aber idiomatischer Wortschatz.
Der Satz MUSS sinnvoll, logisch und praktisch nützlich sein: etwas, das ein Erwachsener im echten Leben genau so sagen oder schreiben würde (Arbeit, Amt, Arzt, Vermieter, E-Mail, Besprechung usw.). Ein Satz = EIN zusammenhängender Gedanke; keine zwei unabhängigen Ereignisse mit "und"/"aber" verknüpfen; keine absurden oder künstlichen Kombinationen, keine Lehrbuch-Floskeln.
${words.length ? "Benutze in der deutschen Übersetzung dieses Wort NUR, wenn es natürlich in eine realistische Situation passt; sonst lass es weg: " + words.join("; ") + "." : ""}
Antworte NUR mit JSON: {"situation": "kurz: wer sagt das wem und wann (Deutsch)", "ru": "russischer Satz", "de": "eine korrekte, natürliche deutsche Musterübersetzung", "woerter": ["tatsächlich benutzte Zielwörter"]}`;
}

export function translatePrompt(de) {
  return `Übersetze diesen deutschen Satz ins Russische: natürlich, wie ein Muttersprachler es sagen würde, inhaltlich genau, ohne Zusätze.
Satz: "${de}"
Antworte NUR mit JSON: {"ru": "russische Übersetzung"}`;
}

export function checkPrompt(ru, de, ans) {
  return `Bewerte die Übersetzung eines russischsprachigen Lernenden.
Russischer Originalsatz: "${ru}"
Musterübersetzung (nur Orientierung, andere korrekte Varianten sind gleichwertig): "${de}"
Antwort des Lernenden: "${ans}"
Prüfe Grammatik (Kasus, Artikel, Verbstellung, Konjugation, Präpositionen), Rechtschreibung (inkl. Groß-/Kleinschreibung, Umlaute, ß) und ob die Bedeutung stimmt. Satzzeichen am Ende ignorieren.
Note 0–10: 10 = fehlerfrei und natürlich; −1 pro kleinem Fehler (Tippfehler, Groß-/Kleinschreibung), −2 pro Grammatikfehler, −3 bei Bedeutungsfehler oder fehlendem Satzteil; nicht unter 0.
Prüfe ZUERST die Bedeutung: Fehlt ein Satzteil des Originals oder ist etwas falsch übersetzt, ist das ein Bedeutungsfehler (−3 je Teil) und gehört mit in "fehler". Übersetzt die Antwort einen ganz anderen Satz, ist die Note höchstens 1.
Liste jeden Fehler einzeln. Erklärungen und Kommentar IMMER auf Russisch (kyrillisch), auch wenn alles richtig ist.
Antworte NUR mit JSON: {"note": Zahl, "korrigiert": "die Antwort des Lernenden mit minimalen Korrekturen", "fehler": [{"falsch": "...", "richtig": "...", "erklaerung": "kurze Erklärung auf Russisch"}], "alternative": "eine natürliche Musterlösung", "kommentar": "1 Satz Lob oder Hinweis auf Russisch"}`;
}

// Parse the first JSON object out of a model's text answer.
export function parseJSON(text) {
  if (text && typeof text === "object") return text;
  const m = String(text || "").match(/\{[\s\S]*\}/);
  if (!m) return null;
  try { return JSON.parse(m[0]); } catch { return null; }
}

// payload: {set, today, de, w} -> stores the sentence, returns the client response
export async function applyTranslate(env, p, d, engine) {
  const ru = d && str(d.ru, 400);
  if (!ru || !/[\u0400-\u04FF]/.test(ru) || /[A-Za-zÄÖÜäöüß]{3,}/.test(ru.replace(/\b(SPS|PDF|USB|LED|CPU|HMI|IT|GmbH|E-Mail|WLAN)\b/g, "")))
    return { error: "bad translation" };
  const id = newId(), words = p.w ? [p.w] : [];
  await env.DB.prepare("INSERT INTO satz (id, set_id, level, ru, de, words, created, due) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, p.set, engine, ru, p.de, JSON.stringify(words), Date.now(), p.today).run();
  return { id, ru, de: p.de, words, tries: 0, best: null, repeat: false, engine, ...(await counts(env.DB, p.set)) };
}

// payload: {id, today, answer} -> grades, stores progress, returns the client response
export async function applyCheck(env, p, d, engine) {
  if (!d) return { error: "bad answer" };
  const row = await env.DB.prepare("SELECT * FROM satz WHERE id = ?").bind(p.id).first();
  if (!row) return { error: "not found" };
  const fehler = (Array.isArray(d.fehler) ? d.fehler : []).slice(0, 12)
    .map((f) => ({ falsch: str(f.falsch, 200), richtig: str(f.richtig, 200), erklaerung: str(f.erklaerung, 400) }))
    .filter((f) => f.falsch || f.richtig);
  let note = Math.max(0, Math.min(10, Math.round(Number(d.note))));
  if (!Number.isFinite(note)) note = 0;
  const tries = row.tries + 1, done = note === 10 ? 1 : 0;
  const due = done ? p.today : addDays(p.today, nextGap(note, tries));
  await env.DB.prepare("UPDATE satz SET tries = ?, best = max(coalesce(best, 0), ?), last_note = ?, last = ?, due = ?, done = ? WHERE id = ?")
    .bind(tries, note, note, p.today, due, done, row.id).run();
  return { due, done: !!done, tries, note, engine, korrigiert: str(d.korrigiert, 600), fehler,
    alternative: str(d.alternative, 600), kommentar: str(d.kommentar, 400) };
}

// payload: {set, today, level} -> stores a newly composed sentence
export async function applyGenerate(env, p, d, engine) {
  const ru = d && str(d.ru, 400), de = d && str(d.de, 400);
  if (!ru || !de || !/[\u0400-\u04FF]/.test(ru)) return { error: "bad answer" };
  const id = newId(), words = (Array.isArray(d.woerter) ? d.woerter : []).map((w) => str(w, 60)).filter(Boolean).slice(0, 4);
  await env.DB.prepare("INSERT INTO satz (id, set_id, level, ru, de, words, created, due) VALUES (?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(id, p.set, p.level, ru, de, JSON.stringify(words), Date.now(), p.today).run();
  return { id, ru, de, words, tries: 0, best: null, repeat: false, engine, ...(await counts(env.DB, p.set)) };
}

export async function promptFor(env, kind, p) {
  if (kind === "generate") return generatePrompt(p.level, p.words || []);
  if (kind === "translate") return translatePrompt(p.de);
  const row = await env.DB.prepare("SELECT ru, de FROM satz WHERE id = ?").bind(p.id).first();
  return row ? checkPrompt(row.ru, row.de || "", p.answer) : null;
}
export const apply = (env, kind, p, d, engine) =>
  ({ generate: applyGenerate, translate: applyTranslate, check: applyCheck })[kind](env, p, d, engine);

// Run a task right here with Workers AI.
export async function runCloudflare(env, kind, p) {
  const prompt = await promptFor(env, kind, p);
  if (!prompt) return { error: "not found" };
  const r = await aiJSON(env, SYSTEM[kind], prompt, kind === "translate" ? 800 : 2500);
  if (r.error) return { error: r.error };
  return apply(env, kind, p, r.data, "cloudflare");
}
