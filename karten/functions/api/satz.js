// Sentence translation RU -> DE (Workers AI).
// POST {action:"new", level, words:["der Termin (встреча)", ...]} -> {ru, de, words}
// POST {action:"check", ru, de, answer} -> {note, korrigiert, fehler[], alternative, kommentar}
import { aiJSON, json } from "../../lib/words.js";

const LEVELS = ["A2", "B1", "B2"];
const str = (v, n) => String(v ?? "").trim().slice(0, n);
const TOPICS = ["Arbeit als SPS-Techniker in einer Fabrik", "Weiterbildungskurs und Prüfung", "Werkstatt und Wartung",
  "Einkaufen und Behörden", "Wohnung und Nachbarn", "Freizeit und Familie", "Arzt und Gesundheit", "Verkehr und Bahn",
  "Gespräch mit Kollegen", "Telefonat oder E-Mail"];

export async function onRequestPost({ request, env }) {
  let b;
  try { b = await request.json(); } catch { return json({ error: "json" }, 400); }
  if (b.action === "new") {
    const level = LEVELS.includes(b.level) ? b.level : "B1";
    const words = (Array.isArray(b.words) ? b.words : []).map((w) => str(w, 120)).filter(Boolean).slice(0, 3);
    const topic = TOPICS[Math.floor(Math.random() * TOPICS.length)];
    const prompt = `Erstelle EINEN russischen Satz zum Übersetzen ins Deutsche für einen Lernenden auf Niveau ${level}.
Thema: ${topic}. Natürlich und alltagsnah, 8–18 Wörter.
${words.length ? "Die deutsche Übersetzung soll diese Wörter benutzen (Bedeutung in Klammern): " + words.join("; ") + "." : ""}
Antworte NUR mit JSON: {"ru": "russischer Satz", "de": "eine korrekte, natürliche deutsche Musterübersetzung", "woerter": ["deutsche Zielwörter aus der Musterübersetzung"]}`;
    const r = await aiJSON(env, "Du bist Deutschlehrer für russischsprachige Erwachsene. Antworte nur mit JSON.", prompt, 1200);
    if (r.error || !r.data.ru || !/[\u0400-\u04FF]/.test(r.data.ru)) return json({ error: r.error || "bad answer" }, 502);
    return json({ ru: str(r.data.ru, 400), de: str(r.data.de, 400), words: (r.data.woerter || []).map((w) => str(w, 60)).slice(0, 5) });
  }
  if (b.action === "check") {
    const ru = str(b.ru, 400), de = str(b.de, 400), ans = str(b.answer, 600);
    if (!ru || !ans) return json({ error: "empty" }, 400);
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
    return json({ note, korrigiert: str(d.korrigiert, 600), fehler, alternative: str(d.alternative, 600), kommentar: str(d.kommentar, 400) });
  }
  return json({ error: "action" }, 400);
}
