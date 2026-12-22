"""Rule-based German verb conjugation for the card import.

Produces Präsens, Präteritum and Perfekt for all six persons. Runs once at
import time; the site only displays the stored tables.

Strong / irregular verbs come from STRONG (base verb without prefix), weak
verbs follow the regular rules. Separable and inseparable prefixes are
detected, and the IPA stress mark of the source line is used for ambiguous
prefixes (durch, über, um, unter, wider, wieder, voll, hinter).
"""
import re

PERSONS = ["ich", "du", "er/sie/es", "wir", "ihr", "sie/Sie"]
REFL_AKK = ["mich", "dich", "sich", "uns", "euch", "sich"]
REFL_DAT = ["mir", "dir", "sich", "uns", "euch", "sich"]

# base: (du-Präsens or None, er-Präsens or None, Präteritum 1sg, Partizip II, aux)
# aux: "h" haben, "s" sein, "hs" sein when intransitive, haben with an object
STRONG = {
    "backen": (None, None, "backte", "gebacken", "h"),
    "befehlen": ("befiehlst", "befiehlt", "befahl", "befohlen", "h"),
    "beginnen": (None, None, "begann", "begonnen", "h"),
    "beißen": (None, None, "biss", "gebissen", "h"),
    "bergen": ("birgst", "birgt", "barg", "geborgen", "h"),
    "bersten": ("birst", "birst", "barst", "geborsten", "s"),
    "bewegen": (None, None, "bewog", "bewogen", "h"),
    "biegen": (None, None, "bog", "gebogen", "hs"),
    "bieten": (None, None, "bot", "geboten", "h"),
    "binden": (None, None, "band", "gebunden", "h"),
    "bitten": (None, None, "bat", "gebeten", "h"),
    "blasen": ("bläst", "bläst", "blies", "geblasen", "h"),
    "bleiben": (None, None, "blieb", "geblieben", "s"),
    "braten": ("brätst", "brät", "briet", "gebraten", "h"),
    "brechen": ("brichst", "bricht", "brach", "gebrochen", "hs"),
    "brennen": (None, None, "brannte", "gebrannt", "h"),
    "bringen": (None, None, "brachte", "gebracht", "h"),
    "denken": (None, None, "dachte", "gedacht", "h"),
    "dringen": (None, None, "drang", "gedrungen", "s"),
    "dürfen": None, "können": None, "müssen": None, "sollen": None, "wollen": None, "mögen": None,
    "empfehlen": ("empfiehlst", "empfiehlt", "empfahl", "empfohlen", "h"),
    "erlöschen": ("erlischst", "erlischt", "erlosch", "erloschen", "s"),
    "essen": ("isst", "isst", "aß", "gegessen", "h"),
    "fahren": ("fährst", "fährt", "fuhr", "gefahren", "hs"),
    "fallen": ("fällst", "fällt", "fiel", "gefallen", "s"),
    "fangen": ("fängst", "fängt", "fing", "gefangen", "h"),
    "fechten": ("fichtst", "ficht", "focht", "gefochten", "h"),
    "finden": (None, None, "fand", "gefunden", "h"),
    "flechten": ("flichtst", "flicht", "flocht", "geflochten", "h"),
    "fliegen": (None, None, "flog", "geflogen", "hs"),
    "fliehen": (None, None, "floh", "geflohen", "s"),
    "fließen": (None, None, "floss", "geflossen", "s"),
    "fressen": ("frisst", "frisst", "fraß", "gefressen", "h"),
    "frieren": (None, None, "fror", "gefroren", "h"),
    "gären": (None, None, "gor", "gegoren", "h"),
    "gebären": (None, None, "gebar", "geboren", "h"),
    "geben": ("gibst", "gibt", "gab", "gegeben", "h"),
    "gedeihen": (None, None, "gedieh", "gediehen", "s"),
    "gehen": (None, None, "ging", "gegangen", "s"),
    "gelingen": (None, None, "gelang", "gelungen", "s"),
    "gelten": ("giltst", "gilt", "galt", "gegolten", "h"),
    "genesen": (None, None, "genas", "genesen", "s"),
    "genießen": (None, None, "genoss", "genossen", "h"),
    "geschehen": ("geschiehst", "geschieht", "geschah", "geschehen", "s"),
    "gewinnen": (None, None, "gewann", "gewonnen", "h"),
    "gießen": (None, None, "goss", "gegossen", "h"),
    "gleichen": (None, None, "glich", "geglichen", "h"),
    "gleiten": (None, None, "glitt", "geglitten", "s"),
    "graben": ("gräbst", "gräbt", "grub", "gegraben", "h"),
    "greifen": (None, None, "griff", "gegriffen", "h"),
    "haben": None,
    "halten": ("hältst", "hält", "hielt", "gehalten", "h"),
    "hängen": (None, None, "hing", "gehangen", "h"),
    "hauen": (None, None, "haute", "gehauen", "h"),
    "heben": (None, None, "hob", "gehoben", "h"),
    "heißen": (None, None, "hieß", "geheißen", "h"),
    "helfen": ("hilfst", "hilft", "half", "geholfen", "h"),
    "kennen": (None, None, "kannte", "gekannt", "h"),
    "klingen": (None, None, "klang", "geklungen", "h"),
    "kneifen": (None, None, "kniff", "gekniffen", "h"),
    "kommen": (None, None, "kam", "gekommen", "s"),
    "kriechen": (None, None, "kroch", "gekrochen", "s"),
    "laden": ("lädst", "lädt", "lud", "geladen", "h"),
    "lassen": ("lässt", "lässt", "ließ", "gelassen", "h"),
    "laufen": ("läufst", "läuft", "lief", "gelaufen", "s"),
    "leiden": (None, None, "litt", "gelitten", "h"),
    "leihen": (None, None, "lieh", "geliehen", "h"),
    "lesen": ("liest", "liest", "las", "gelesen", "h"),
    "liegen": (None, None, "lag", "gelegen", "h"),
    "lügen": (None, None, "log", "gelogen", "h"),
    "meiden": (None, None, "mied", "gemieden", "h"),
    "messen": ("misst", "misst", "maß", "gemessen", "h"),
    "misslingen": (None, None, "misslang", "misslungen", "s"),
    "nehmen": ("nimmst", "nimmt", "nahm", "genommen", "h"),
    "nennen": (None, None, "nannte", "genannt", "h"),
    "pfeifen": (None, None, "pfiff", "gepfiffen", "h"),
    "preisen": (None, None, "pries", "gepriesen", "h"),
    "raten": ("rätst", "rät", "riet", "geraten", "h"),
    "reiben": (None, None, "rieb", "gerieben", "h"),
    "reißen": (None, None, "riss", "gerissen", "hs"),
    "reiten": (None, None, "ritt", "geritten", "hs"),
    "rennen": (None, None, "rannte", "gerannt", "s"),
    "riechen": (None, None, "roch", "gerochen", "h"),
    "ringen": (None, None, "rang", "gerungen", "h"),
    "rinnen": (None, None, "rann", "geronnen", "s"),
    "rufen": (None, None, "rief", "gerufen", "h"),
    "saufen": ("säufst", "säuft", "soff", "gesoffen", "h"),
    "schaffen": (None, None, "schuf", "geschaffen", "h"),  # 'erschaffen'; weak 'schaffen' handled below
    "scheiden": (None, None, "schied", "geschieden", "h"),
    "scheinen": (None, None, "schien", "geschienen", "h"),
    "schelten": ("schiltst", "schilt", "schalt", "gescholten", "h"),
    "schieben": (None, None, "schob", "geschoben", "h"),
    "schießen": (None, None, "schoss", "geschossen", "h"),
    "schlafen": ("schläfst", "schläft", "schlief", "geschlafen", "h"),
    "schlagen": ("schlägst", "schlägt", "schlug", "geschlagen", "h"),
    "schleichen": (None, None, "schlich", "geschlichen", "s"),
    "schleifen": (None, None, "schliff", "geschliffen", "h"),
    "schließen": (None, None, "schloss", "geschlossen", "h"),
    "schlingen": (None, None, "schlang", "geschlungen", "h"),
    "schmeißen": (None, None, "schmiss", "geschmissen", "h"),
    "schmelzen": ("schmilzt", "schmilzt", "schmolz", "geschmolzen", "hs"),
    "schneiden": (None, None, "schnitt", "geschnitten", "h"),
    "schreiben": (None, None, "schrieb", "geschrieben", "h"),
    "schreien": (None, None, "schrie", "geschrien", "h"),
    "schreiten": (None, None, "schritt", "geschritten", "s"),
    "schweigen": (None, None, "schwieg", "geschwiegen", "h"),
    "schwellen": ("schwillst", "schwillt", "schwoll", "geschwollen", "s"),
    "schwimmen": (None, None, "schwamm", "geschwommen", "hs"),
    "schwinden": (None, None, "schwand", "geschwunden", "s"),
    "schwingen": (None, None, "schwang", "geschwungen", "h"),
    "schwören": (None, None, "schwor", "geschworen", "h"),
    "sehen": ("siehst", "sieht", "sah", "gesehen", "h"),
    "sein": None,
    "senden": (None, None, "sandte", "gesandt", "h"),
    "singen": (None, None, "sang", "gesungen", "h"),
    "sinken": (None, None, "sank", "gesunken", "s"),
    "sinnen": (None, None, "sann", "gesonnen", "h"),
    "sitzen": (None, None, "saß", "gesessen", "h"),
    "spinnen": (None, None, "spann", "gesponnen", "h"),
    "sprechen": ("sprichst", "spricht", "sprach", "gesprochen", "h"),
    "springen": (None, None, "sprang", "gesprungen", "s"),
    "stechen": ("stichst", "sticht", "stach", "gestochen", "h"),
    "stehen": (None, None, "stand", "gestanden", "h"),
    "stehlen": ("stiehlst", "stiehlt", "stahl", "gestohlen", "h"),
    "steigen": (None, None, "stieg", "gestiegen", "s"),
    "sterben": ("stirbst", "stirbt", "starb", "gestorben", "s"),
    "stinken": (None, None, "stank", "gestunken", "h"),
    "stoßen": ("stößt", "stößt", "stieß", "gestoßen", "hs"),
    "streichen": (None, None, "strich", "gestrichen", "h"),
    "streiten": (None, None, "stritt", "gestritten", "h"),
    "tragen": ("trägst", "trägt", "trug", "getragen", "h"),
    "treffen": ("triffst", "trifft", "traf", "getroffen", "h"),
    "treiben": (None, None, "trieb", "getrieben", "h"),
    "treten": ("trittst", "tritt", "trat", "getreten", "hs"),
    "trinken": (None, None, "trank", "getrunken", "h"),
    "trügen": (None, None, "trog", "getrogen", "h"),
    "tun": None,
    "verderben": ("verdirbst", "verdirbt", "verdarb", "verdorben", "h"),
    "vergessen": ("vergisst", "vergisst", "vergaß", "vergessen", "h"),
    "verlieren": (None, None, "verlor", "verloren", "h"),
    "verzeihen": (None, None, "verzieh", "verziehen", "h"),
    "wachsen": ("wächst", "wächst", "wuchs", "gewachsen", "s"),
    "waschen": ("wäschst", "wäscht", "wusch", "gewaschen", "h"),
    "weichen": (None, None, "wich", "gewichen", "s"),
    "weisen": (None, None, "wies", "gewiesen", "h"),
    "wenden": (None, None, "wandte", "gewandt", "h"),
    "werben": ("wirbst", "wirbt", "warb", "geworben", "h"),
    "werden": None,
    "werfen": ("wirfst", "wirft", "warf", "geworfen", "h"),
    "wiegen": (None, None, "wog", "gewogen", "h"),
    "winden": (None, None, "wand", "gewunden", "h"),
    "wissen": None,
    "ziehen": (None, None, "zog", "gezogen", "hs"),
    "zwingen": (None, None, "zwang", "gezwungen", "h"),
}

# Präsens irregular 6 forms + Präteritum 1sg + Partizip + aux
FULL = {
    "sein": (["bin", "bist", "ist", "sind", "seid", "sind"], "war", "gewesen", "s"),
    "haben": (["habe", "hast", "hat", "haben", "habt", "haben"], "hatte", "gehabt", "h"),
    "werden": (["werde", "wirst", "wird", "werden", "werdet", "werden"], "wurde", "geworden", "s"),
    "tun": (["tue", "tust", "tut", "tun", "tut", "tun"], "tat", "getan", "h"),
    "wissen": (["weiß", "weißt", "weiß", "wissen", "wisst", "wissen"], "wusste", "gewusst", "h"),
    "dürfen": (["darf", "darfst", "darf", "dürfen", "dürft", "dürfen"], "durfte", "gedurft", "h"),
    "können": (["kann", "kannst", "kann", "können", "könnt", "können"], "konnte", "gekonnt", "h"),
    "müssen": (["muss", "musst", "muss", "müssen", "müsst", "müssen"], "musste", "gemusst", "h"),
    "sollen": (["soll", "sollst", "soll", "sollen", "sollt", "sollen"], "sollte", "gesollt", "h"),
    "wollen": (["will", "willst", "will", "wollen", "wollt", "wollen"], "wollte", "gewollt", "h"),
    "mögen": (["mag", "magst", "mag", "mögen", "mögt", "mögen"], "mochte", "gemocht", "h"),
}

# transitive compounds of the strong 'hängen' are weak (hängte auf, aufgehängt)
WEAK_INF = {"aufhängen", "anhängen", "umhängen", "zuhängen", "einhängen", "aushängen_trans"}
# weak verbs that are strong only in some meanings: treat as weak
WEAK_OVERRIDE = {"schaffen", "bewegen", "hängen_trans", "senden", "wenden"}
# weak verbs with 'sein'
SEIN_WEAK = {"scheitern", "platzen", "reisen", "wandern", "folgen", "begegnen", "passieren", "landen",
             "klettern", "stolpern", "eilen", "rasen", "stürzen", "joggen", "starten", "zerfallen",
             "verunglücken", "wachen_auf", "explodieren", "sterben"}
SEIN_FULL = {"aufstehen", "einschlafen", "auftauchen", "ausreifen", "ausscheiden", "aufwachen", "erwachen", "verreisen", "umziehen", "ausziehen_s", "einziehen_s", "abreisen",
             "ankommen", "auftreten", "eintreten", "zurückkehren", "aussteigen", "einsteigen"}

INSEP_SEIN = {"verkommen", "entkommen", "gelingen", "misslingen", "geschehen", "verschwinden", "entstehen",
              "ergehen", "vergehen", "zerfallen", "verfallen", "erscheinen", "ertrinken", "entfliehen", "entweichen",
              "verunglücken", "erstarren", "entgleiten", "verbleiben", "gedeihen", "genesen", "zerbrechen", "erblinden",
              "ersticken", "verhungern", "verdursten", "verreisen", "erwachen", "entgleisen", "gelangen", "begegnen", "geraten"}
SEPARABLE = sorted("""überein woher aufrecht hierher umher näher klar wohl inne stand haus einher schief kaputt leicht sicher schwer bekannt hoch raus rein rüber runter rum drauf dran drin ab an auf aus bei bereit dabei dar daran davon dazu dazwischen durch ein empor entgegen entlang
fern fest fort frei gegenüber gleich heim her herab heran herauf heraus herbei herein herüber herum herunter hervor
hin hinab hinauf hinaus hinein hinüber hinunter hinzu hoch kennen kund los mit nach nieder statt teil um voran
voraus vorbei vorher vor vorüber wahr weg weiter wieder zu zurecht zurück zusammen auseinander übrig hinterher
""".split(), key=len, reverse=True)
INSEPARABLE = ["miss", "emp", "ent", "zer", "be", "er", "ge", "ver"]
AMBIGUOUS = {"durch", "über", "um", "unter", "wider", "wieder", "voll", "hinter"}
AMBIG_DEFAULT_SEP = {"um", "wieder"}
NOT_VERBS = {"urlöschen", "gewiesen", "worden", "hätten", "möchten", "würden", "wegen", "zusammen", "morgen", "gestern", "unten", "oben", "hinten", "außen", "innen", "eben",
             "entgegen", "trotzdem", "vorhanden", "den", "einen", "keinen", "seinen", "meinen", "ihren", "allen",
             "eigenen", "anderen", "denen", "dessen", "deren", "zwischen", "neben", "gegen", "ohne", "selten",
             "nebenbei", "offen", "verschieden", "zufrieden", "genügend", "gelegen", "trocken", "golden",
             "seltenen", "beiden", "vielen", "wenigen", "dagegen", "hinwegen", "übrigen", "schlechten", "guten",
             "verboten", "erlaubt", "angemessen", "gewogen", "verlegen", "verschwiegen", "erfahren", "besonderen"}


def _strip_e(inf):
    if inf.endswith(("eln", "ern")):
        return inf[:-1]
    if inf in ("tun", "sein"):
        return inf[:-1]
    return inf[:-2] if inf.endswith("en") else inf[:-1]


def _needs_e(stem):
    """e-insertion: arbeit-e-t, rechn-e-t, öffn-e-t."""
    if stem.endswith(("d", "t")):
        return True
    if re.search(r"[^lrhmn][mn]$", stem) and not stem.endswith(("mm", "nn")):
        return True
    return False


def split_prefix(inf, ipa=""):
    """Return (separable_prefix, inseparable?, base)."""
    for p in SEPARABLE:
        if inf.startswith(p) and len(inf) - len(p) >= 3:
            if any(len(a) > len(p) and inf.startswith(a) for a in AMBIGUOUS):
                continue
            rest = inf[len(p):]
            if p in AMBIGUOUS:
                sep = _stress_on_prefix(ipa, p)
                if sep is None:
                    sep = p in AMBIG_DEFAULT_SEP
                if not sep:
                    return "", True, inf
            if not re.search(r"[aeiouäöü].*n$", rest):
                continue
            # don't split words like 'beten', 'antworten', 'erinnern' wrongly
            if rest in ("ten", "den", "nen", "ern", "eln"):
                continue
            if inf in ("antworten", "beinhalten", "beabsichtigen", "beanspruchen", "beantragen", "beantworten",
                       "beauftragen", "beeinflussen", "beeindrucken", "bearbeiten", "beachten", "beobachten",
                       "beurteilen", "beeilen", "beeinträchtigen", "beenden"):
                continue
            if p == "zu" and inf.startswith("zuck"):
                continue
            if p == "vorher" and rest.startswith("r"):  # vorherrschen = vor + herrschen
                continue
            return p, False, rest
    for p in AMBIGUOUS:
        if inf.startswith(p) and len(inf) - len(p) >= 3:
            sep = _stress_on_prefix(ipa, p)
            if sep is None:
                sep = p in AMBIG_DEFAULT_SEP
            if sep:
                return p, False, inf[len(p):]
            return "", True, inf
    for p in INSEPARABLE:
        if inf.startswith(p) and len(inf) - len(p) >= 4 and inf not in ("geben", "gehen", "gelten", "beten",
                                                                         "erben", "ernten", "gelingen", "genießen", "geschehen", "gewinnen"):
            return "", True, inf
    return "", False, inf


def _stress_on_prefix(ipa, prefix):
    if not ipa:
        return None
    # take the last IPA word (the verb is usually last)
    w = ipa.strip("[]/ ").split()[-1] if ipa.strip("[]/ ").split() else ""
    if not w:
        return None
    if w.startswith("ˈ"):
        return True
    if "ˈ" in w:
        return False
    return None


def _strong_lookup(base):
    if base in WEAK_OVERRIDE:
        return None
    if base in STRONG:
        return base
    # strong verb with inseparable prefix: verstehen -> stehen, bekommen -> kommen
    for p in INSEPARABLE + sorted(AMBIGUOUS, key=len, reverse=True):
        if base.startswith(p) and base[len(p):] in STRONG and base[len(p):] not in WEAK_OVERRIDE:
            return base[len(p):]
    return None


def conjugate(inf, ipa="", refl=None):
    """Return dict with present/past/perfect lists of 6 forms (already with persons)."""
    sep, insep, base = split_prefix(inf, ipa)
    core = base
    prefix_insep = ""
    key = None if inf in WEAK_INF else _strong_lookup(core)
    if key and key != core:
        prefix_insep = core[: len(core) - len(key)]
    pres, past, part, aux = _forms(core, key, prefix_insep, insep)
    if prefix_insep and aux in ("s", "hs") and core not in INSEP_SEIN:
        aux = "h"
    if core in INSEP_SEIN:
        aux = "s"
    if sep:
        part = sep + part
    if inf in SEIN_FULL or base in SEIN_WEAK:
        aux = "s"
    return {"pres": pres, "past": past, "part": part, "aux": aux, "sep": sep}


def _forms(core, key, prefix_insep, insep_flag=False):
    if key in FULL or core in FULL:
        k = key if key in FULL else core
        pres6, prat, part, aux = FULL[k]
        pres6 = [prefix_insep + x for x in pres6]
        return pres6, _past(prefix_insep + prat, weak=prat.endswith("te")), _part(prefix_insep, part), aux
    if key:
        du, er, prat, part, aux = STRONG[key]
        stem = _strip_e(core)
        reg = _weak_present(stem, core)
        if du:
            reg[1] = prefix_insep + du
            reg[2] = prefix_insep + er
        return reg, _past(prefix_insep + prat, weak=prat.endswith("te") and key in (
            "bringen", "denken", "kennen", "nennen", "brennen", "rennen", "senden", "wenden", "backen", "hauen")), \
            _part(prefix_insep, part), aux
    # weak
    stem = _strip_e(core)
    e = "e" if _needs_e(stem) else ""
    prat = stem + e + "te"
    insep = insep_flag or any(core.startswith(p) and len(core) - len(p) >= 4 for p in INSEPARABLE) or core.endswith("ieren")
    if core in ("beten", "erben", "ernten"):
        insep = False
    part = (stem + e + "t") if insep else ("ge" + stem + e + "t")
    return _weak_present(stem, core), _past(prat, weak=True), part, "h"


def _part(prefix_insep, part):
    if not prefix_insep:
        return part
    return prefix_insep + (part[2:] if part.startswith("ge") else part)


def _weak_present(stem, inf):
    if inf.endswith("eln"):
        s1 = stem[:-2] + "le"  # lächle
        return [s1, stem + "st", stem + "t", inf, stem + "t", inf]
    if inf.endswith("ern"):
        return [stem + "e", stem + "st", stem + "t", inf, stem + "t", inf]
    e = "e" if _needs_e(stem) else ""
    du = stem + (e + "st" if not stem.endswith(("s", "ß", "z", "x")) or e else "t")
    if stem.endswith(("s", "ß", "z", "x")):
        du = stem + "t"
    return [stem + "e", du, stem + e + "t", inf, stem + e + "t", inf]


def _past(p1, weak):
    if weak:
        return [p1, p1 + "st", p1, p1 + "n", p1 + "t", p1 + "n"]
    if p1.endswith(("d", "t")):
        return [p1, p1 + "est", p1, p1 + "en", p1 + "et", p1 + "en"]
    if p1.endswith(("s", "ß", "z")):
        return [p1, p1 + "est", p1, p1 + "en", p1 + "t", p1 + "en"]
    if p1.endswith("ie") or p1.endswith("ieh") and False:
        return [p1, p1 + "st", p1, p1 + "n", p1 + "t", p1 + "n"]
    return [p1, p1 + "st", p1, p1 + "en", p1 + "t", p1 + "en"]


def _fix_ie(forms):
    # schrie -> schrieen -> schrien
    return [re.sub(r"ieen$", "ien", f) for f in forms]


def head_verb(phrase):
    """Find (infinitive, reflexive kind, extra words) in a card phrase."""
    if re.search(r"[,…]|\.\.\.|\bdass\b|\bwenn\b", phrase, re.I):
        return None
    p = re.sub(r"\([^)]*\)", " ", phrase)
    p = re.sub(r"\+\s*\w+\.?", " ", p)
    toks = [t for t in re.split(r"[\s/]+", p) if t]
    if not toks:
        return None
    last = toks[-1].strip(".;:")
    if not re.fullmatch(r"[a-zäöüß]+", last) or last in NOT_VERBS:
        return None
    if not (last.endswith(("en", "ern", "eln")) or last in ("sein", "tun")):
        return None
    if len(toks) >= 2 and toks[-2] == "zu":
        return None
    refl = None
    if "sich" in toks:
        dat = bool(re.search(r"sich\s*\(\s*Dat", phrase)) or bool(re.match(r"sich\s+(etwas|einen|eine|ein|den|die|das)\b", phrase))
        refl = "dat" if dat else "akk"
        if re.match(r"sich\s+(etwas\s+)?(nicht\s+)?\w+\s+lassen$", phrase):
            refl = "akk"
    # 'lassen'-constructions and 'sein' predicates conjugate the last verb
    return last, refl


def conjugate_phrase(phrase, gram_notes, ipa=""):
    hv = head_verb(phrase)
    if not hv:
        return None
    inf, refl = hv
    c = conjugate(inf, ipa)
    aux = c["aux"]
    joined = " ".join(gram_notes)
    m = re.search(r"\b(hat|ist)\s+(sich\s+)?([a-zäöüß]+)\b", joined)
    if m:
        aux = "h" if m.group(1) == "hat" else "s"
        c["part"] = m.group(3)
    if aux == "hs":
        aux = "h" if re.search(r"\b(etwas|jemanden|einen|eine|ein|den|das)\b", phrase) else "s"
    if refl:
        aux = "h"
    rp = REFL_DAT if refl == "dat" else REFL_AKK
    sep = c["sep"]
    pres = _fix_ie(c["pres"])
    past = _fix_ie(c["past"])
    rows = []
    aux_forms = ["habe", "hast", "hat", "haben", "habt", "haben"] if aux == "h" else ["bin", "bist", "ist", "sind", "seid", "sind"]
    for i in range(6):
        r = (" " + rp[i]) if refl else ""
        s = (" " + sep) if sep else ""
        rows.append([PERSONS[i], pres[i] + r + s, past[i] + r + s, aux_forms[i] + r + " " + c["part"]])
    return {"inf": ("sich " if refl else "") + inf, "rows": rows}
