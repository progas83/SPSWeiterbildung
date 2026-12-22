// Rule-based German verb conjugation (port of tools/conjugate.py, keep both in sync).
// Data tables are generated from conjugate.py.
const D = {"STRONG": {"backen": [null, null, "backte", "gebacken", "h"], "befehlen": ["befiehlst", "befiehlt", "befahl", "befohlen", "h"], "beginnen": [null, null, "begann", "begonnen", "h"], "beißen": [null, null, "biss", "gebissen", "h"], "bergen": ["birgst", "birgt", "barg", "geborgen", "h"], "bersten": ["birst", "birst", "barst", "geborsten", "s"], "bewegen": [null, null, "bewog", "bewogen", "h"], "biegen": [null, null, "bog", "gebogen", "hs"], "bieten": [null, null, "bot", "geboten", "h"], "binden": [null, null, "band", "gebunden", "h"], "bitten": [null, null, "bat", "gebeten", "h"], "blasen": ["bläst", "bläst", "blies", "geblasen", "h"], "bleiben": [null, null, "blieb", "geblieben", "s"], "braten": ["brätst", "brät", "briet", "gebraten", "h"], "brechen": ["brichst", "bricht", "brach", "gebrochen", "hs"], "brennen": [null, null, "brannte", "gebrannt", "h"], "bringen": [null, null, "brachte", "gebracht", "h"], "denken": [null, null, "dachte", "gedacht", "h"], "dringen": [null, null, "drang", "gedrungen", "s"], "dürfen": null, "können": null, "müssen": null, "sollen": null, "wollen": null, "mögen": null, "empfehlen": ["empfiehlst", "empfiehlt", "empfahl", "empfohlen", "h"], "erlöschen": ["erlischst", "erlischt", "erlosch", "erloschen", "s"], "essen": ["isst", "isst", "aß", "gegessen", "h"], "fahren": ["fährst", "fährt", "fuhr", "gefahren", "hs"], "fallen": ["fällst", "fällt", "fiel", "gefallen", "s"], "fangen": ["fängst", "fängt", "fing", "gefangen", "h"], "fechten": ["fichtst", "ficht", "focht", "gefochten", "h"], "finden": [null, null, "fand", "gefunden", "h"], "flechten": ["flichtst", "flicht", "flocht", "geflochten", "h"], "fliegen": [null, null, "flog", "geflogen", "hs"], "fliehen": [null, null, "floh", "geflohen", "s"], "fließen": [null, null, "floss", "geflossen", "s"], "fressen": ["frisst", "frisst", "fraß", "gefressen", "h"], "frieren": [null, null, "fror", "gefroren", "h"], "gären": [null, null, "gor", "gegoren", "h"], "gebären": [null, null, "gebar", "geboren", "h"], "geben": ["gibst", "gibt", "gab", "gegeben", "h"], "gedeihen": [null, null, "gedieh", "gediehen", "s"], "gehen": [null, null, "ging", "gegangen", "s"], "gelingen": [null, null, "gelang", "gelungen", "s"], "gelten": ["giltst", "gilt", "galt", "gegolten", "h"], "genesen": [null, null, "genas", "genesen", "s"], "genießen": [null, null, "genoss", "genossen", "h"], "geschehen": ["geschiehst", "geschieht", "geschah", "geschehen", "s"], "gewinnen": [null, null, "gewann", "gewonnen", "h"], "gießen": [null, null, "goss", "gegossen", "h"], "gleichen": [null, null, "glich", "geglichen", "h"], "gleiten": [null, null, "glitt", "geglitten", "s"], "graben": ["gräbst", "gräbt", "grub", "gegraben", "h"], "greifen": [null, null, "griff", "gegriffen", "h"], "haben": null, "halten": ["hältst", "hält", "hielt", "gehalten", "h"], "hängen": [null, null, "hing", "gehangen", "h"], "hauen": [null, null, "haute", "gehauen", "h"], "heben": [null, null, "hob", "gehoben", "h"], "heißen": [null, null, "hieß", "geheißen", "h"], "helfen": ["hilfst", "hilft", "half", "geholfen", "h"], "kennen": [null, null, "kannte", "gekannt", "h"], "klingen": [null, null, "klang", "geklungen", "h"], "kneifen": [null, null, "kniff", "gekniffen", "h"], "kommen": [null, null, "kam", "gekommen", "s"], "kriechen": [null, null, "kroch", "gekrochen", "s"], "laden": ["lädst", "lädt", "lud", "geladen", "h"], "lassen": ["lässt", "lässt", "ließ", "gelassen", "h"], "laufen": ["läufst", "läuft", "lief", "gelaufen", "s"], "leiden": [null, null, "litt", "gelitten", "h"], "leihen": [null, null, "lieh", "geliehen", "h"], "lesen": ["liest", "liest", "las", "gelesen", "h"], "liegen": [null, null, "lag", "gelegen", "h"], "lügen": [null, null, "log", "gelogen", "h"], "meiden": [null, null, "mied", "gemieden", "h"], "messen": ["misst", "misst", "maß", "gemessen", "h"], "misslingen": [null, null, "misslang", "misslungen", "s"], "nehmen": ["nimmst", "nimmt", "nahm", "genommen", "h"], "nennen": [null, null, "nannte", "genannt", "h"], "pfeifen": [null, null, "pfiff", "gepfiffen", "h"], "preisen": [null, null, "pries", "gepriesen", "h"], "raten": ["rätst", "rät", "riet", "geraten", "h"], "reiben": [null, null, "rieb", "gerieben", "h"], "reißen": [null, null, "riss", "gerissen", "hs"], "reiten": [null, null, "ritt", "geritten", "hs"], "rennen": [null, null, "rannte", "gerannt", "s"], "riechen": [null, null, "roch", "gerochen", "h"], "ringen": [null, null, "rang", "gerungen", "h"], "rinnen": [null, null, "rann", "geronnen", "s"], "rufen": [null, null, "rief", "gerufen", "h"], "saufen": ["säufst", "säuft", "soff", "gesoffen", "h"], "schaffen": [null, null, "schuf", "geschaffen", "h"], "scheiden": [null, null, "schied", "geschieden", "h"], "scheinen": [null, null, "schien", "geschienen", "h"], "schelten": ["schiltst", "schilt", "schalt", "gescholten", "h"], "schieben": [null, null, "schob", "geschoben", "h"], "schießen": [null, null, "schoss", "geschossen", "h"], "schlafen": ["schläfst", "schläft", "schlief", "geschlafen", "h"], "schlagen": ["schlägst", "schlägt", "schlug", "geschlagen", "h"], "schleichen": [null, null, "schlich", "geschlichen", "s"], "schleifen": [null, null, "schliff", "geschliffen", "h"], "schließen": [null, null, "schloss", "geschlossen", "h"], "schlingen": [null, null, "schlang", "geschlungen", "h"], "schmeißen": [null, null, "schmiss", "geschmissen", "h"], "schmelzen": ["schmilzt", "schmilzt", "schmolz", "geschmolzen", "hs"], "schneiden": [null, null, "schnitt", "geschnitten", "h"], "schreiben": [null, null, "schrieb", "geschrieben", "h"], "schreien": [null, null, "schrie", "geschrien", "h"], "schreiten": [null, null, "schritt", "geschritten", "s"], "schweigen": [null, null, "schwieg", "geschwiegen", "h"], "schwellen": ["schwillst", "schwillt", "schwoll", "geschwollen", "s"], "schwimmen": [null, null, "schwamm", "geschwommen", "hs"], "schwinden": [null, null, "schwand", "geschwunden", "s"], "schwingen": [null, null, "schwang", "geschwungen", "h"], "schwören": [null, null, "schwor", "geschworen", "h"], "sehen": ["siehst", "sieht", "sah", "gesehen", "h"], "sein": null, "senden": [null, null, "sandte", "gesandt", "h"], "singen": [null, null, "sang", "gesungen", "h"], "sinken": [null, null, "sank", "gesunken", "s"], "sinnen": [null, null, "sann", "gesonnen", "h"], "sitzen": [null, null, "saß", "gesessen", "h"], "spinnen": [null, null, "spann", "gesponnen", "h"], "sprechen": ["sprichst", "spricht", "sprach", "gesprochen", "h"], "springen": [null, null, "sprang", "gesprungen", "s"], "stechen": ["stichst", "sticht", "stach", "gestochen", "h"], "stehen": [null, null, "stand", "gestanden", "h"], "stehlen": ["stiehlst", "stiehlt", "stahl", "gestohlen", "h"], "steigen": [null, null, "stieg", "gestiegen", "s"], "sterben": ["stirbst", "stirbt", "starb", "gestorben", "s"], "stinken": [null, null, "stank", "gestunken", "h"], "stoßen": ["stößt", "stößt", "stieß", "gestoßen", "hs"], "streichen": [null, null, "strich", "gestrichen", "h"], "streiten": [null, null, "stritt", "gestritten", "h"], "tragen": ["trägst", "trägt", "trug", "getragen", "h"], "treffen": ["triffst", "trifft", "traf", "getroffen", "h"], "treiben": [null, null, "trieb", "getrieben", "h"], "treten": ["trittst", "tritt", "trat", "getreten", "hs"], "trinken": [null, null, "trank", "getrunken", "h"], "trügen": [null, null, "trog", "getrogen", "h"], "tun": null, "verderben": ["verdirbst", "verdirbt", "verdarb", "verdorben", "h"], "vergessen": ["vergisst", "vergisst", "vergaß", "vergessen", "h"], "verlieren": [null, null, "verlor", "verloren", "h"], "verzeihen": [null, null, "verzieh", "verziehen", "h"], "wachsen": ["wächst", "wächst", "wuchs", "gewachsen", "s"], "waschen": ["wäschst", "wäscht", "wusch", "gewaschen", "h"], "weichen": [null, null, "wich", "gewichen", "s"], "weisen": [null, null, "wies", "gewiesen", "h"], "wenden": [null, null, "wandte", "gewandt", "h"], "werben": ["wirbst", "wirbt", "warb", "geworben", "h"], "werden": null, "werfen": ["wirfst", "wirft", "warf", "geworfen", "h"], "wiegen": [null, null, "wog", "gewogen", "h"], "winden": [null, null, "wand", "gewunden", "h"], "wissen": null, "ziehen": [null, null, "zog", "gezogen", "hs"], "zwingen": [null, null, "zwang", "gezwungen", "h"]}, "FULL": {"sein": [["bin", "bist", "ist", "sind", "seid", "sind"], "war", "gewesen", "s"], "haben": [["habe", "hast", "hat", "haben", "habt", "haben"], "hatte", "gehabt", "h"], "werden": [["werde", "wirst", "wird", "werden", "werdet", "werden"], "wurde", "geworden", "s"], "tun": [["tue", "tust", "tut", "tun", "tut", "tun"], "tat", "getan", "h"], "wissen": [["weiß", "weißt", "weiß", "wissen", "wisst", "wissen"], "wusste", "gewusst", "h"], "dürfen": [["darf", "darfst", "darf", "dürfen", "dürft", "dürfen"], "durfte", "gedurft", "h"], "können": [["kann", "kannst", "kann", "können", "könnt", "können"], "konnte", "gekonnt", "h"], "müssen": [["muss", "musst", "muss", "müssen", "müsst", "müssen"], "musste", "gemusst", "h"], "sollen": [["soll", "sollst", "soll", "sollen", "sollt", "sollen"], "sollte", "gesollt", "h"], "wollen": [["will", "willst", "will", "wollen", "wollt", "wollen"], "wollte", "gewollt", "h"], "mögen": [["mag", "magst", "mag", "mögen", "mögt", "mögen"], "mochte", "gemocht", "h"]}, "WEAK_INF": ["anhängen", "aufhängen", "aushängen_trans", "einhängen", "umhängen", "zuhängen"], "WEAK_OVERRIDE": ["bewegen", "hängen_trans", "schaffen", "senden", "wenden"], "SEIN_WEAK": ["begegnen", "eilen", "explodieren", "folgen", "joggen", "klettern", "landen", "passieren", "platzen", "rasen", "reisen", "scheitern", "starten", "sterben", "stolpern", "stürzen", "verunglücken", "wachen_auf", "wandern", "zerfallen"], "SEIN_FULL": ["abreisen", "ankommen", "aufstehen", "auftauchen", "auftreten", "aufwachen", "ausreifen", "ausscheiden", "aussteigen", "ausziehen_s", "einschlafen", "einsteigen", "eintreten", "einziehen_s", "erwachen", "umziehen", "verreisen", "zurückkehren"], "INSEP_SEIN": ["begegnen", "entfliehen", "entgleisen", "entgleiten", "entkommen", "entstehen", "entweichen", "erblinden", "ergehen", "erscheinen", "erstarren", "ersticken", "ertrinken", "erwachen", "gedeihen", "gelangen", "gelingen", "genesen", "geraten", "geschehen", "misslingen", "verbleiben", "verdursten", "verfallen", "vergehen", "verhungern", "verkommen", "verreisen", "verschwinden", "verunglücken", "zerbrechen", "zerfallen"], "SEPARABLE": ["auseinander", "dazwischen", "gegenüber", "hinterher", "aufrecht", "entgegen", "herunter", "hinunter", "zusammen", "überein", "hierher", "bekannt", "entlang", "herüber", "hinüber", "vorüber", "zurecht", "einher", "schief", "kaputt", "leicht", "sicher", "schwer", "runter", "bereit", "gleich", "herauf", "heraus", "herbei", "herein", "hervor", "hinauf", "hinaus", "hinein", "kennen", "nieder", "voraus", "vorbei", "vorher", "weiter", "wieder", "zurück", "woher", "umher", "näher", "stand", "rüber", "drauf", "dabei", "daran", "davon", "durch", "empor", "herab", "heran", "herum", "hinab", "hinzu", "statt", "voran", "übrig", "klar", "wohl", "inne", "haus", "hoch", "raus", "rein", "dran", "drin", "dazu", "fern", "fest", "fort", "frei", "heim", "hoch", "kund", "nach", "teil", "wahr", "rum", "auf", "aus", "bei", "dar", "ein", "her", "hin", "los", "mit", "vor", "weg", "ab", "an", "um", "zu"], "INSEPARABLE": ["miss", "emp", "ent", "zer", "be", "er", "ge", "ver"], "AMBIGUOUS": ["hinter", "wieder", "durch", "wider", "unter", "über", "voll", "um"], "AMBIG_DEFAULT_SEP": ["um", "wieder"], "NOT_VERBS": ["allen", "anderen", "angemessen", "außen", "beiden", "besonderen", "dagegen", "den", "denen", "deren", "dessen", "eben", "eigenen", "einen", "entgegen", "erfahren", "erlaubt", "gegen", "gelegen", "genügend", "gestern", "gewiesen", "gewogen", "golden", "guten", "hinten", "hinwegen", "hätten", "ihren", "innen", "keinen", "meinen", "morgen", "möchten", "neben", "nebenbei", "oben", "offen", "ohne", "schlechten", "seinen", "selten", "seltenen", "trocken", "trotzdem", "unten", "urlöschen", "verboten", "verlegen", "verschieden", "verschwiegen", "vielen", "vorhanden", "wegen", "wenigen", "worden", "würden", "zufrieden", "zusammen", "zwischen", "übrigen"]};
const PERSONS = ["ich", "du", "er/sie/es", "wir", "ihr", "sie/Sie"];
const REFL_AKK = ["mich", "dich", "sich", "uns", "euch", "sich"];
const REFL_DAT = ["mir", "dir", "sich", "uns", "euch", "sich"];
const S = (a) => new Set(a);
const WEAK_INF = S(D.WEAK_INF), WEAK_OVERRIDE = S(D.WEAK_OVERRIDE), SEIN_WEAK = S(D.SEIN_WEAK), SEIN_FULL = S(D.SEIN_FULL),
  INSEP_SEIN = S(D.INSEP_SEIN), AMBIG_DEFAULT_SEP = S(D.AMBIG_DEFAULT_SEP), NOT_VERBS = S(D.NOT_VERBS);
const { STRONG, FULL, SEPARABLE, INSEPARABLE, AMBIGUOUS } = D;
const AMBIG_SET = S(AMBIGUOUS);
const ends = (s, arr) => arr.some((x) => s.endsWith(x));
const B = "(?<![\\p{L}\\d_])", E = "(?![\\p{L}\\d_])"; // unicode word boundaries
const NO_SPLIT = S(["antworten", "beinhalten", "beabsichtigen", "beanspruchen", "beantragen", "beantworten",
  "beauftragen", "beeinflussen", "beeindrucken", "bearbeiten", "beachten", "beobachten",
  "beurteilen", "beeilen", "beeinträchtigen", "beenden"]);
const INSEP_EXC = S(["geben", "gehen", "gelten", "beten", "erben", "ernten", "gelingen", "genießen", "geschehen", "gewinnen"]);

function stripE(inf) {
  if (ends(inf, ["eln", "ern"])) return inf.slice(0, -1);
  if (inf === "tun" || inf === "sein") return inf.slice(0, -1);
  return inf.endsWith("en") ? inf.slice(0, -2) : inf.slice(0, -1);
}
function needsE(stem) {
  if (ends(stem, ["d", "t"])) return true;
  if (/[^lrhmn][mn]$/.test(stem) && !ends(stem, ["mm", "nn"])) return true;
  return false;
}
function stressOnPrefix(ipa) {
  if (!ipa) return null;
  const parts = ipa.replace(/^[\[\]\/ ]+|[\[\]\/ ]+$/g, "").split(/\s+/).filter(Boolean);
  const w = parts.length ? parts[parts.length - 1] : "";
  if (!w) return null;
  if (w.startsWith("ˈ")) return true;
  if (w.includes("ˈ")) return false;
  return null;
}
function splitPrefix(inf, ipa) {
  for (const p of SEPARABLE) {
    if (inf.startsWith(p) && inf.length - p.length >= 3) {
      if (AMBIGUOUS.some((a) => a.length > p.length && inf.startsWith(a))) continue;
      const rest = inf.slice(p.length);
      if (AMBIG_SET.has(p)) {
        let sep = stressOnPrefix(ipa);
        if (sep === null) sep = AMBIG_DEFAULT_SEP.has(p);
        if (!sep) return ["", true, inf];
      }
      if (!/[aeiouäöü].*n$/.test(rest)) continue;
      if (["ten", "den", "nen", "ern", "eln"].includes(rest)) continue;
      if (NO_SPLIT.has(inf)) continue;
      if (p === "zu" && inf.startsWith("zuck")) continue;
      if (p === "vorher" && rest.startsWith("r")) continue; // vorherrschen = vor + herrschen
      return [p, false, rest];
    }
  }
  for (const p of AMBIGUOUS) {
    if (inf.startsWith(p) && inf.length - p.length >= 3) {
      let sep = stressOnPrefix(ipa);
      if (sep === null) sep = AMBIG_DEFAULT_SEP.has(p);
      if (sep) return [p, false, inf.slice(p.length)];
      return ["", true, inf];
    }
  }
  for (const p of INSEPARABLE) {
    if (inf.startsWith(p) && inf.length - p.length >= 4 && !INSEP_EXC.has(inf)) return ["", true, inf];
  }
  return ["", false, inf];
}
function strongLookup(base) {
  if (WEAK_OVERRIDE.has(base)) return null;
  if (base in STRONG) return base;
  for (const p of INSEPARABLE.concat(AMBIGUOUS)) {
    const r = base.slice(p.length);
    if (base.startsWith(p) && r in STRONG && !WEAK_OVERRIDE.has(r)) return r;
  }
  return null;
}
function part_(pi, part) { return pi ? pi + (part.startsWith("ge") ? part.slice(2) : part) : part; }
function weakPresent(stem, inf) {
  if (inf.endsWith("eln")) return [stem.slice(0, -2) + "le", stem + "st", stem + "t", inf, stem + "t", inf];
  if (inf.endsWith("ern")) return [stem + "e", stem + "st", stem + "t", inf, stem + "t", inf];
  const e = needsE(stem) ? "e" : "";
  let du = stem + (!ends(stem, ["s", "ß", "z", "x"]) || e ? e + "st" : "t");
  if (ends(stem, ["s", "ß", "z", "x"])) du = stem + "t";
  return [stem + "e", du, stem + e + "t", inf, stem + e + "t", inf];
}
function past(p1, weak) {
  if (weak) return [p1, p1 + "st", p1, p1 + "n", p1 + "t", p1 + "n"];
  if (ends(p1, ["d", "t"])) return [p1, p1 + "est", p1, p1 + "en", p1 + "et", p1 + "en"];
  if (ends(p1, ["s", "ß", "z"])) return [p1, p1 + "est", p1, p1 + "en", p1 + "t", p1 + "en"];
  if (p1.endsWith("ie")) return [p1, p1 + "st", p1, p1 + "n", p1 + "t", p1 + "n"];
  return [p1, p1 + "st", p1, p1 + "en", p1 + "t", p1 + "en"];
}
const WEAK_TE = S(["bringen", "denken", "kennen", "nennen", "brennen", "rennen", "senden", "wenden", "backen", "hauen"]);
function forms(core, key, pi, insepFlag) {
  if ((key && key in FULL) || core in FULL) {
    const k = key && key in FULL ? key : core;
    const [p6, prat, part, aux] = FULL[k];
    return [p6.map((x) => pi + x), past(pi + prat, prat.endsWith("te")), part_(pi, part), aux];
  }
  if (key) {
    const [du, er, prat, part, aux] = STRONG[key];
    const reg = weakPresent(stripE(core), core);
    if (du) { reg[1] = pi + du; reg[2] = pi + er; }
    return [reg, past(pi + prat, prat.endsWith("te") && WEAK_TE.has(key)), part_(pi, part), aux];
  }
  const stem = stripE(core);
  const e = needsE(stem) ? "e" : "";
  let insep = insepFlag || INSEPARABLE.some((p) => core.startsWith(p) && core.length - p.length >= 4) || core.endsWith("ieren");
  if (["beten", "erben", "ernten"].includes(core)) insep = false;
  const part = insep ? stem + e + "t" : "ge" + stem + e + "t";
  return [weakPresent(stem, core), past(stem + e + "te", true), part, "h"];
}
export function conjugate(inf, ipa = "") {
  const [sep, insep, base] = splitPrefix(inf, ipa);
  const core = base;
  let pi = "";
  const key = WEAK_INF.has(inf) ? null : strongLookup(core);
  if (key && key !== core) pi = core.slice(0, core.length - key.length);
  let [pres, pst, part, aux] = forms(core, key, pi, insep);
  if (pi && (aux === "s" || aux === "hs") && !INSEP_SEIN.has(core)) aux = "h";
  if (INSEP_SEIN.has(core)) aux = "s";
  if (sep) part = sep + part;
  if (SEIN_FULL.has(inf) || SEIN_WEAK.has(base)) aux = "s";
  return { pres, past: pst, part, aux, sep };
}
const fixIe = (f) => f.map((x) => x.replace(/ieen$/, "ien"));
export function headVerb(phrase) {
  if (new RegExp(`[,…]|\\.\\.\\.|${B}dass${E}|${B}wenn${E}`, "iu").test(phrase)) return null;
  let p = phrase.replace(/\([^)]*\)/g, " ");
  p = p.replace(/\+\s*[\p{L}\d_]+\.?/gu, " ");
  const toks = p.split(/[\s\/]+/).filter(Boolean);
  if (!toks.length) return null;
  const last = toks[toks.length - 1].replace(/^[.;:]+|[.;:]+$/g, "");
  if (!/^[a-zäöüß]+$/.test(last) || NOT_VERBS.has(last)) return null;
  if (!(ends(last, ["en", "ern", "eln"]) || last === "sein" || last === "tun")) return null;
  if (toks.length >= 2 && toks[toks.length - 2] === "zu") return null;
  let refl = null;
  if (toks.includes("sich")) {
    const dat = /sich\s*\(\s*Dat/.test(phrase) || new RegExp(`^sich\\s+(etwas|einen|eine|ein|den|die|das)${E}`, "u").test(phrase);
    refl = dat ? "dat" : "akk";
    if (/^sich\s+(etwas\s+)?(nicht\s+)?[\p{L}\d_]+\s+lassen$/u.test(phrase)) refl = "akk";
  }
  return [last, refl];
}
export function conjugatePhrase(phrase, gramNotes = [], ipa = "") {
  const hv = headVerb(phrase);
  if (!hv) return null;
  const [inf, refl] = hv;
  const c = conjugate(inf, ipa);
  let aux = c.aux;
  const m = new RegExp(`${B}(hat|ist)\\s+(sich\\s+)?([a-zäöüß]+)${E}`, "u").exec(gramNotes.join(" "));
  if (m) { aux = m[1] === "hat" ? "h" : "s"; c.part = m[3]; }
  if (aux === "hs") aux = new RegExp(`${B}(etwas|jemanden|einen|eine|ein|den|das)${E}`, "u").test(phrase) ? "h" : "s";
  if (refl) aux = "h";
  const rp = refl === "dat" ? REFL_DAT : REFL_AKK;
  const pres = fixIe(c.pres), pst = fixIe(c.past);
  const auxF = aux === "h" ? ["habe", "hast", "hat", "haben", "habt", "haben"] : ["bin", "bist", "ist", "sind", "seid", "sind"];
  const rows = [];
  for (let i = 0; i < 6; i++) {
    const r = refl ? " " + rp[i] : "", s = c.sep ? " " + c.sep : "";
    rows.push([PERSONS[i], pres[i] + r + s, pst[i] + r + s, auxF[i] + r + " " + c.part]);
  }
  return { inf: (refl ? "sich " : "") + inf, rows };
}
