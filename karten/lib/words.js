// Helpers for site-side word entry: noun lookup in D1, card building, Workers AI.
import { conjugatePhrase } from "./conjugate.js";

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });

const ART = /^(der|die|das)\s+(.+)$/i;

async function lookup(db, lemma) {
  return db.prepare("SELECT art, pl FROM nouns WHERE lemma = ?").bind(lemma).first();
}
// Plural of a compound that is not in the dictionary: Haustür -> Tür -> Haustüren
async function compoundPlural(db, noun) {
  const tails = [];
  for (let i = 2; i < noun.length - 3; i++) tails.push(noun.slice(i, i + 1).toUpperCase() + noun.slice(i + 1));
  if (!tails.length) return null;
  const { results } = await db.prepare(
    `SELECT lemma, art, pl FROM nouns WHERE lemma IN (${tails.map(() => "?").join(",")})`).bind(...tails).all();
  for (const t of tails) {                       // longest tail first
    const r = results.find((x) => x.lemma === t);
    if (r) return { art: r.art, pl: r.pl ? noun.slice(0, noun.length - t.length) + r.pl.toLowerCase() : "" };
  }
  return null;
}

// Detect noun / verb / phrase and fill the grammar fields.
export async function analyse(db, input) {
  let s = input.trim().replace(/\s+/g, " ");
  const out = { w: s, art: "", pl: "", g: "", vb: null, kind: "phrase", known: false };
  const m = ART.exec(s);
  let words = (m ? m[2] : s).split(" ");
  let noun = words[words.length - 1];
  const looksNoun = m || (/^\p{Lu}/u.test(noun) && words.length <= 3 && words.slice(0, -1).every((w) => /^[a-zäöüß]+e[nrsm]?$/.test(w)));
  let hit = null;
  if (looksNoun) hit = await lookup(db, noun);
  else if (words.length === 1 && !/(en|ern|eln)$/.test(s) && /^[a-zäöüß]+$/.test(s)) {
    const cap = s[0].toUpperCase() + s.slice(1);    // "haus" -> "Haus"
    hit = await lookup(db, cap);
    if (hit) { noun = cap; words = [cap]; }
  }
  if (looksNoun || hit) {
    if (!hit && /^\p{Lu}/u.test(noun)) hit = await compoundPlural(db, noun);
    out.kind = "noun";
    out.known = !!(hit && hit.art);
    out.art = m ? m[1].toLowerCase() : (hit && hit.art) || "";
    out.w = words.join(" ");
    const pl = hit && hit.pl;
    if (pl && pl !== "—" && pl !== "-" ) {
      const adjs = words.slice(0, -1).map((w) => (w.endsWith("e") ? w + "n" : w));
      out.pl = ["die", ...adjs, pl].join(" ");
    }
    return out;
  }
  const vb = conjugatePhrase(s, [], "");
  if (vb) { out.kind = "verb"; out.vb = vb; }
  return out;
}

// Tested 13.12.2026 on German→Russian: gpt-oss-120b best, mistral-small close; llama 8B/scout weaker.
const MODELS = ["@cf/openai/gpt-oss-120b", "@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.3-70b-instruct-fp8-fast"];

// Russian translation, everyday example and a fill-in sentence from Workers AI.
const CYR = /[\u0400-\u04FF]/, LAT = /[A-Za-zÄÖÜäöüß]/;
function pickText(r) {
  if (!r) return "";
  if (typeof r.response === "object" && r.response) return r.response;
  if (typeof r.response === "string") return r.response;
  if (r.choices && r.choices[0]) return r.choices[0].message?.content || r.choices[0].text || "";
  if (Array.isArray(r.output)) {
    for (const o of r.output) for (const c of o.content || []) if (c.type === "output_text") return c.text;
  }
  return "";
}
// Generic JSON call with the same model fallback; returns {data, model} or {error}.
export async function aiJSON(env, system, prompt, maxTokens = 1500) {
  if (!env.AI) return { error: "AI binding missing" };
  let lastErr = "";
  for (const model of env.AI_MODEL ? [env.AI_MODEL, ...MODELS] : MODELS) {
    try {
      const r = await env.AI.run(model, {
        messages: [{ role: "system", content: system }, { role: "user", content: prompt }],
        max_tokens: maxTokens, temperature: 0.4,
      });
      let d = pickText(r);
      if (typeof d === "string") { const j = d.match(/\{[\s\S]*\}/); d = j ? JSON.parse(j[0]) : null; }
      if (!d || typeof d !== "object") throw new Error("empty answer");
      return { data: d, model };
    } catch (e) { lastErr = model + ": " + String(e && e.message || e); }
  }
  return { error: lastErr.split("\n")[0].slice(0, 200) };
}

export async function aiFill(env, a, only) {
  if (!env.AI) return { error: "AI binding missing" };
  const head = (a.art ? a.art + " " : "") + a.w;
  const prompt =
`Немецкое слово или выражение для словарной карточки: «${head}».
Ответь только JSON-объектом с ключами:
"translation": перевод на русский язык кириллицей. Только русские слова: без немецких слов, без транслитерации, без артиклей и пометок вроде «+ Dat». 1–3 значения через «; », самое частое первым. Возвратный глагол переводи возвратным глаголом.
"example": одно естественное разговорное немецкое предложение уровня B1 (до 12 слов), в котором есть это слово.
"cloze": то же предложение, где ровно одно слово (форма изучаемого слова) заменено на ___.
"answer": слово, которое стояло на месте ___, ровно как в example.`;
  let lastErr = "";
  const models = only ? [only] : env.AI_MODEL ? [env.AI_MODEL, ...MODELS] : MODELS;
  for (const model of models) {
    try {
      const r = await env.AI.run(model, {
        messages: [
          { role: "system", content: "Ты опытный переводчик с немецкого на русский и помогаешь делать словарные карточки. Отвечай только JSON." },
          { role: "user", content: prompt },
        ],
        max_tokens: 1200, temperature: 0.2,
      });
      let d = pickText(r);
      if (typeof d === "string") { const j = d.match(/\{[\s\S]*\}/); d = j ? JSON.parse(j[0]) : null; }
      if (!d || !d.translation) throw new Error("empty answer");
      // keep only Russian variants
      const t = String(d.translation).split(/\s*[;\n]\s*/).map((x) => x.trim())
        .filter((x, i, all) => x && CYR.test(x) && !LAT.test(x) && all.indexOf(x) === i).slice(0, 3).join("; ");
      if (!t) throw new Error("no Russian translation: " + String(d.translation).slice(0, 80));
      const ex = String(d.example || "").trim().replace(/^[,;\s]+/, "");
      let cz = null;
      const s = String(d.cloze || "").trim().replace(/^[,;\s]+/, ""), ans = String(d.answer || "").trim();
      if (s.split("___").length === 2 && ans && s.replace("___", ans) === ex) cz = { s, a: ans, alt: [] };
      return { t, ex, cz, model };
    } catch (e) { lastErr = model + ": " + String(e && e.message || e); }
  }
  return { error: lastErr.split("\n")[0].slice(0, 200) };
}

const str = (v, n) => String(v ?? "").trim().slice(0, n);
// Validate a card coming from the form; conjugation is recomputed on the server.
export function cleanCard(b) {
  const c = {
    w: str(b.w, 120), art: /^(der|die|das)$/.test(b.art) ? b.art : "", pl: str(b.pl, 120),
    ipa: str(b.ipa, 80), g: str(b.g, 200), t: str(b.t, 300), ex: str(b.ex, 400), vb: null, cz: null,
  };
  if (!c.w || !c.t) return null;
  if (!c.art) c.vb = conjugatePhrase(c.w, c.g ? [c.g] : [], c.ipa);
  const cz = b.cz || {};
  const s = str(cz.s, 400), a = str(cz.a, 80);
  if (s.split("___").length === 2 && a) {
    c.cz = { s, a, alt: (Array.isArray(cz.alt) ? cz.alt : String(cz.alt || "").split(",")).map((x) => str(x, 60)).filter(Boolean).slice(0, 8) };
  }
  return c;
}
