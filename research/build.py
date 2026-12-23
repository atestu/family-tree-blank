"""Merge the research files into app/data.js. Run after any change in research/."""
import base64, datetime, difflib, glob, hashlib, html, json, os, re, sys, unicodedata
R = os.path.dirname(os.path.abspath(__file__)); APP = os.path.join(os.path.dirname(R), "app")
load = lambda *p: json.load(open(os.path.join(R, *p), encoding="utf-8"))
core = load("core.json"); S = load("settings.json"); FR = load("fr.json"); IN_FRENCH = S.get("language", "fr") == "fr"; YEAR = datetime.date.today().year
people, evidence, warn, todo = {}, {}, [], []
FIELDS = dict(given="", surname="", sex="U", birthDate="", birthPlace="", deathDate="", deathPlace="", occupation="", marriage="",
              fatherId="", motherId="", parentStatus="unknown", spouseIds=[], evidenceIds=[], burial="", notes="")
PARENTS = ("fatherId", "motherId"); LEVELS = ("uncertain", "probable", "family", "confirmed")          # from the weakest proof to the strongest
DOCS = {"birth", "marriage", "death", "baptism", "burial", "grave", "notice", "census", "decennial table", "military", "migration", "land", "will", "memorial", "family", "press", "other"}
for k in ("evidence", "stories", "open", "graves", "lost"): core.setdefault(k, [])
core.setdefault("placeAliases", {})

# ---------- French ----------
# The research files stay in English; the app is in French. fr.json holds the wording, these rules cover the repetitive labels.
RULES = {
 "positionOnImage": [(r"(?i)left and right pages", "pages de gauche et de droite"), (r"(?i)(?:(foot|top) of (?:the )?)?(left|right) page(?:,? (bottom|top|middle|foot)\b)?", lambda m: {"": "", "foot": "bas de la ", "bottom": "bas de la ", "top": "haut de la ", "middle": "milieu de la "}[(m[1] or m[3] or "").lower()] + {"left": "page de gauche", "right": "page de droite"}[m[2].lower()]),
  (r"(?i)\bacts (\d+) and (\d+)", r"actes n° \1 et \2"), (r"(?i)\bact (?:no\. )?(\d+)", r"acte n° \1"), (r"\bhousehold about (\d+)", r"ménage \1 environ"), (r"\bhousehold (\d+)", r"ménage \1"), (r"\bhouse (\d+)", r"maison \1"), (r"\blines? (\d+) onwards", r"à partir de la ligne \1"), (r"\blines (\d+)(?:-| to )(\d+)", lambda m: f"lignes {m[1]} {'et' if int(m[2]) - int(m[1]) == 1 else 'à'} {m[2]}"), (r"\bline (\d+)", r"ligne \1"),
  (r"(?:continues|ends) on (?:the )?next (?:image|scan) (?=\[)", "suite sur "), (r"(?:continues|ends) on (?:the )?next (?:image|scan)", "suite sur l'image suivante"), (r" to (?=page|haut|bas)", ", puis "), (r"\blast act\b", "dernier acte"), (r"\b(?:continues|ends) on", "suite sur"), (r"\bbegins on", "début sur"), (r"\bsignatures on", "signatures sur"), (r"\bhamlet of (?=[AEIOUHÉ])", "hameau d'"), (r"\bhamlet of", "hameau de"), (r"\bdeaths\b", "décès"), (r"\bbirths\b", "naissances"), (r"\bmarriages\b", "mariages"), (r"\(p\. (\d+)\)", r"(p. \1)"), (r" and ", " et "), (r"suite sur (?=page)", "suite sur la ")],
 "given": [(r"\((?:also|or) ", "(ou ")],
 "registerTitle": [(r"\bNMD\b", "naissances, mariages, décès"), (r"\bMD\b", "mariages, décès"), (r"^Tables \(", "Tables décennales ("), (r"\bbirths\b", "naissances"), (r"\bmarriages\b", "mariages"), (r"\bdeaths\b", "décès"), (r"\bbaptisms\b", "baptêmes"), (r"\bburials\b", "inhumations"), (r"\b(?:census|recensement) (?=\d)", "recensement de ")],
 "occupation": [(r"\b(\d\d)(\d\d)-(\d\d)\b(?!\d)", r"\1\2-\1\3"), (r"\((?:weaver|farrier|shepherd|wet nurse|flax spinner|spinner|charcoal burner|stone breaker|carpenter|joiner|sailor|fisherman|farmer|day labourer|labourer|woodcutter|servant)\)", ""), (r",? later ", ", puis "), (r",? then ", ", puis "), (r" and ", " et "), (r" at ", " à "), (r" +(?=,|$)", "")], "imageName": [(r"(?<=\d) of (?=\d)", " sur "), (r"(?<=\d) and (?=\d)", " et "), (r"(?<=\d) to (?=\d)", " à ")],
}
ENGLISH = re.compile(r"\b(the|and|of|with|then|later|at|to|on|in|not|act|page of|born|died|before|after|about|left|right|next|household|hamlet|near|found|year|census|births?|deaths?|marriages?|continues|ends|begins|his|her|by|from|weaver|farmer|servant|parish|middle|top|bottom|foot|signed|registered|first|last|scan|whole)\b", re.I)
TRADE = set("sur agriculteur au aubergiste bas berger bergère boucher boulanger boulangère bourrelier bûcheron casseur charbonnier charpentier charretier charron cordonnier couturière couvreur cultivateur cultivatrice d de des domestique du en et ferrant fileuse forgeron garde habits instituteur institutrice jardinier journalier journalière laboureur la le lin maçon maire manouvrier manouvrière maréchal marchand marchande marin marine maître menuisier meunier meunière ménagère nourrice ouvrier ouvrière pierres propriétaire puis pêcheur sabotier scieur servante tailleur tisserand tisserande toilier tonnelier tourneur vigneron à".split())   # anything else in a trade needs its own line in fr.json, place names included
PLACED = set("page pages de gauche droite et du bas haut milieu la le les acte actes n lignes ligne partir suite sur l image images suivante début signatures ménage environ maison hameau d décès naissances mariages dernier puis p à au vue".split())
nb = lambda s: re.sub(r"« ", "«\u00a0", re.sub(r" (?=[:;!?»])|(?<=[^\s\u00a0])(?=;)", "\u00a0", s))       # French keeps these signs on the line of the word before them
def french(s, kind="text"):
    if not s or not IN_FRENCH: return s
    out = FR.get(s)
    if out is None:
        out = s
        for a, b in RULES.get(kind, []): out = re.sub(a, b, out)
        plain, words = re.sub(r"\[image:.*?\]", "", out), lambda t: set(re.findall(r"\b[a-zà-ÿœ]+", t[:1].lower() + t[1:]))
        if kind == "text" or kind == "occupation" and words(out) - TRADE or kind == "positionOnImage" and words(plain) - PLACED or ENGLISH.search(plain) or kind == "imageName" and re.search(r"\b(frame|scan|view|picture)", plain): todo.append((kind, s))
        out = out[:1].upper() + out[1:] if kind == "registerTitle" else out
    if kind == "positionOnImage": out = re.sub(r"\bde (?=\[image:)", "d'", out.rstrip("."))
    return nb(out)

# ---------- comparing two readings ----------
flat = lambda t: "".join(c for c in unicodedata.normalize("NFD", t or "") if not unicodedata.combining(c)).lower()
alike = lambda a, b: difflib.SequenceMatcher(None, *(flat(re.sub(r" *\(.*?\)", "", t)) for t in (a, b))).ratio()
DATE = re.compile(r"(?:(about|before|after) )?(\d{4})(?:-(\d\d)(?:-(\d\d))?)?")
year = lambda s: int(m[0]) if (m := re.search(r"\d{4}", s or "")) else None
def is_date(s):
    m = DATE.fullmatch(s)
    try: return bool(m and datetime.date(int(m[2]), int(m[3] or 1), int(m[4] or 1)) and int(m[2]) <= YEAR)
    except ValueError: return False
def years(s):                                            # the years a date allows
    m = DATE.fullmatch(s or ""); y = int(m[2]) if m else 0
    return m and {"about": (y - 10, y + 10), "before": (0, y), "after": (y, 9999)}.get(m[1], (y, y))
def apart(x, y, slack=2):
    a, b = years(x), years(y); return bool(a and b) and (a[1] + slack < b[0] or b[1] + slack < a[0])
def town(s): s = core["placeAliases"].get(s, s); s = re.sub(r"\s*\(.*\)$|,.*$", "", s or "").strip(); s = core["placeAliases"].get(s, s); return S["merged"].get(s, s)
def clash(k, x, y):
    if not x or not y or x == y: return False
    if k.endswith("Place"): return alike(town(x), town(y)) < .8
    return apart(x, y, 0) or x[:1].isdigit() and y[:1].isdigit() and not (x.startswith(y) or y.startswith(x))
name = lambda p: f"{p['given']} {p['surname']}".strip() + (f" ({p['birthDate'] or '?'} to {p['deathDate'] or '?'})" if p["birthDate"] or p["deathDate"] else "")
def compare(a, b, end):
    for k in ("birthDate", "birthPlace", "deathDate", "deathPlace"):
        if clash(k, a[k], b.get(k, "")): warn.append(f"{a['id']}: two readings of {k}: {a[k]} / {b[k]}. {end}")
def proof(q, *sources):
    """A proof level only covers the parents it was given for. When two sources share the work and disagree, the weaker level is shown."""
    given = [s["parentStatus"] for s in sources if s.get("parentStatus") in LEVELS and any(q[k] and s.get(k) == q[k] for k in PARENTS)]
    if len(set(given)) > 1: warn.append(f"{q['id']}: different proof levels for the parents ({' / '.join(given)}): the weaker one is shown. Settle it in the files")
    return min(given, key=LEVELS.index) if given else "unknown"
def same_people(new):
    """Two researchers can meet the same family under different ids: start from a shared id and walk up both trees together."""
    ids = {}
    def pair(a, b):                                                        # a: id already known, b: id in the new file
        for k in PARENTS:
            x, y = people[a].get(k), new[b].get(k)
            if not x or not y or y in ids or x not in people or y not in new: continue
            p, q = people[x], new[y]
            if alike(p["surname"], q["surname"]) > .7 and alike(p["given"], q["given"]) > .5 and not apart(p["birthDate"], q["birthDate"]) and not apart(p["deathDate"], q["deathDate"]): ids[y] = x; pair(x, y)
            else: warn.append(f"{a}: two readings of the {k[:-2]}: {name(p)} / {name(q)}. Same person or two? Correct one of the files")
    for i in new:
        if i in people: ids[i] = i
    for i in list(ids): pair(i, i)
    return ids
def once(rows, where):
    seen = set()
    for r in rows:
        if r["id"] in seen: warn.append(f"{where}: the id {r['id']} is used twice, only the last one is kept. Give each its own id")
        seen.add(r["id"])

# ---------- what the records say ----------
rejected = []                                            # parents a second reading found wrong: no other file may bring them back unnoticed
files = sorted(glob.glob(os.path.join(R, "lines", "*.json")))
for f in sorted(glob.glob(os.path.join(R, "verify", "*.json"))):
    if not os.path.exists(os.path.join(R, "lines", os.path.basename(f))): warn.append(f"verify/{os.path.basename(f)}: there is no lines/{os.path.basename(f)}, so this second reading is not used")
for f in files:
    line = os.path.basename(f)[:-5]; d = json.load(open(f, encoding="utf-8")); once(d["people"], f"lines/{line}.json"); once(d["evidence"], f"lines/{line}.json")
    vf = os.path.join(R, "verify", line + ".json"); checks, links = {}, {}
    if os.path.exists(vf):
        v = json.load(open(vf, encoding="utf-8")); cut = lambda i: i[len(line) + 1:] if i.startswith(line + ":") else i
        checks = {cut(c["evidenceId"]): c for c in v.get("checks", [])}; links = {l["personId"]: l for l in v.get("links", [])}
        for i, c in checks.items():
            if i not in {e["id"] for e in d["evidence"]}: warn.append(f"verify/{line}.json: no record {i} in lines/{line}.json")
            if c.get("verdict") not in ("confirmed", "misread", "not_found", "unsure"): warn.append(f"verify/{line}.json: {i}: unknown verdict {c.get('verdict')}")
        for i, l in links.items():
            if i not in {p["id"] for p in d["people"]}: warn.append(f"verify/{line}.json: no person {i} in lines/{line}.json")
            if l.get("parentStatus") not in LEVELS + ("unknown", "wrong"): warn.append(f"verify/{line}.json: {i}: unknown parentStatus {l.get('parentStatus')}"); l["parentStatus"] = "uncertain"
    pre = lambda i: f"{line}:{i}"                                           # record ids are only unique inside a line
    for e in d["evidence"]:
        c = checks.get(e["id"], {})
        if c.get("verdict") == "misread" and not c.get("fixed"): warn.append(f"{line}:{e['id']}: misread at the second reading. Correct the record and the people in lines/{line}.json, then add \"fixed\": true to this check in verify/{line}.json")
        evidence[pre(e["id"])] = {**e, "id": pre(e["id"]), "check": c.get("verdict", ""), "correction": c.get("correction", "")}
    new = {}
    for p in d["people"]:
        q = {**{k: (list(v) if isinstance(v, list) else v) for k, v in FIELDS.items()}, **{k: v for k, v in p.items() if k in FIELDS and v}}
        q["id"] = p["id"]; q["evidenceIds"] = [pre(x) for x in q["evidenceIds"]]
        if p.get("living"): q["living"] = True; warn.append(f"lines/{line}.json: {p['id']} is living. Living people belong in core.json, as the family described them")
        l = links.get(p["id"])
        if l and l["parentStatus"] != q["parentStatus"] and (q["fatherId"] or q["motherId"]): q["parentStatus"] = l["parentStatus"]; q["linkNote"] = l.get("reason", "")
        if q["parentStatus"] == "wrong": q["no"] = [q[k] for k in PARENTS if q[k]]; q["fatherId"] = q["motherId"] = ""; q["parentStatus"] = "unknown"
        new[p["id"]] = q
    ids = same_people(new); to = lambda i: ids.get(i, i)
    for q in new.values():
        q["id"] = to(q["id"]); q["fatherId"], q["motherId"] = to(q["fatherId"]), to(q["motherId"]); q["spouseIds"] = [to(i) for i in q["spouseIds"]]
        rejected += [(q["id"], to(x)) for x in q.pop("no", [])]
        old = people.get(q["id"])
        if old:                                                            # keep the fuller entry, fill its gaps from the other, join the sources
            compare(old, q, "Correct one of the files, or give them two ids if they are two people")
            size = lambda x: sum(bool(v) for v in x.values()); a, b = (q, old) if size(q) > size(old) else (old, q)
            q = {**b, **{k: v for k, v in a.items() if v}, "evidenceIds": sorted(set(a["evidenceIds"] + b["evidenceIds"])), "spouseIds": sorted(set(a["spouseIds"] + b["spouseIds"]))}
            q["parentStatus"] = proof(q, a, b)
            for k in ("birthDate", "deathDate"):                           # a full date beats a year
                q[k] = max(a[k], b[k], key=lambda t: bool(re.match(r"\d{4}-\d\d-\d\d", t)))
        people[q["id"]] = q
for c, x in rejected:
    for k in PARENTS:
        if people[c][k] == x: people[c][k] = ""; warn.append(f"{c}: {x} was found wrong as {k[:-2]} at the second reading, but another file still says so. Left out: correct that file")
    if not people[c]["fatherId"] and not people[c]["motherId"]: people[c]["parentStatus"] = "unknown"

# ---------- what the family says ----------
once(core["people"], "core.json"); once(core["evidence"], "core.json")
for e in core["evidence"]:
    evidence[e["id"]] = {"check": "", "correction": "", "proves": "", "commune": "", "date": "", **{k: v for k, v in e.items() if k != "people"}, "told": True}
for p in core["people"]:
    old = people.get(p["id"], {}); mine = {k: v for k, v in p.items() if v and (k, v) != ("parentStatus", "unknown")}
    if not any(mine.get(k) for k in PARENTS): mine.pop("parentStatus", None)
    q = {k: list(v) if isinstance(v, list) else v for k, v in {**FIELDS, **old, **mine}.items()}; people[p["id"]] = q
    if not old: continue
    for k in ("spouseIds", "evidenceIds"): q[k] = list(dict.fromkeys(q[k] + old[k]))
    compare({**old, "id": p["id"]}, mine, "core.json is shown: check with the family")
    for k in PARENTS:
        if old[k] and mine.get(k) and old[k] != mine[k]: warn.append(f"{p['id']}: core.json names {mine[k]} as {k[:-2]}, the records {old[k]}. If they are the same person, use one id; everyone found above {old[k]} is out of the tree until then")
        if (p["id"], mine.get(k)) in rejected: warn.append(f"{p['id']}: core.json names {mine[k]} as {k[:-2]}, but the second reading of the records found that wrong. Check with the family")
    if not (mine.get("parentStatus") and all(mine.get(k) == q[k] for k in PARENTS if q[k])): q["parentStatus"] = proof(q, mine, old)
for e in core["evidence"]:                               # after the people, so that someone known only from the family gets their documents too
    for i in e.get("people", []):
        if i not in people: warn.append(f"{e['id']}: {i} not found")
        elif e["id"] not in people[i]["evidenceIds"]: people[i]["evidenceIds"].append(e["id"])

# ---------- checks ----------
for p in people.values():
    i = p["id"]
    if not re.fullmatch(r"[A-Za-z0-9._-]+", i): warn.append(f"{i}: use only plain letters, digits, dots and hyphens in an id")
    for k in PARENTS:
        if p[k] and p[k] not in people: warn.append(f"{i}: {k} {p[k]} not found"); p[k] = ""
    for k, all_ in (("evidenceIds", evidence), ("spouseIds", people)):
        warn += [f"{i}: {k}: {x} not found" for x in p[k] if x not in all_]; p[k] = [x for x in p[k] if x in all_]
    if (p["fatherId"] or p["motherId"]) and p["parentStatus"] not in LEVELS: warn.append(f"{i}: no proof level for the parents. Set parentStatus to confirmed, family, probable or uncertain; shown as uncertain until then"); p["parentStatus"] = "uncertain"
    warn += [f"{i}: {k} is not a valid date: {p[k]}" for k in ("birthDate", "deathDate") if p[k] and not is_date(p[k])]
    for m in filter(None, (t.strip() for t in p["marriage"].split(";"))):
        if not is_date(re.split(r"\s*[,(]", m)[0]) or len(re.findall(r"\b\d{4}\b", re.sub(r"\(.*?\)", "", m))) > 1: warn.append(f"{i}: marriage not understood: {m}. Write \"1888-10-16, Quimper\", with \"; \" between two marriages")
for p in people.values():
    for x in p["spouseIds"]:
        if p["id"] not in people[x]["spouseIds"]: people[x]["spouseIds"].append(p["id"])
for e in evidence.values():
    if e.get("docType") not in DOCS: warn.append(f"{e['id']}: unknown docType {e.get('docType')}")
    if e["date"] and not is_date(e["date"]) and not re.fullmatch(r"\d{4}-\d{4}", e["date"]): warn.append(f"{e['id']}: not a valid date: {e['date']}")
for l in core["lines"]:
    if l["root"] not in people: warn.append(f"line {l['key']}: its root {l['root']} is not found, so the line is not shown")
for s in core["stories"]:
    warn += [f"story {s['title']}: {i} not found" for i in s.get("people", []) if i not in people] + [f"story {s['title']}: record {r[0]} not found" for r in s.get("records", []) if r[0] not in evidence and not r[0].startswith("https:")]
    s["people"] = [i for i in s.get("people", []) if i in people]; s["records"] = [r for r in s.get("records", []) if r[0] in evidence or r[0].startswith("https:")]
if core["root"] not in people: sys.exit(f"The root {core['root']} is not among the people")
seen, cyc = set(), []
def walk(i, path):
    if i in path: cyc.append(i); return
    seen.add(i); [walk(people[i][k], path + [i]) for k in PARENTS if people[i][k]]
walk(core["root"], [])
if cyc: sys.exit(f"A person is their own ancestor: {cyc}")

# ---------- who may be living ----------
kids = {}
for p in people.values():
    for k in PARENTS: kids.setdefault(p[k], []).append(p)
for p in people.values():
    b, alive = year(p["birthDate"]), not p["deathDate"] or p["deathDate"].startswith("after ")
    if p.get("living") and not alive: warn.append(f"{p['id']}: marked living, with a date of death")
    if not p.get("living") and alive and b and b >= YEAR - 100: p["living"] = True; warn.append(f"{p['id']}: born in {b} with no known death, so treated as living. Put them in core.json with \"living\": true, or give the death, even roughly (\"before 2000\")")
for p in people.values():
    if p.get("living") or p["birthDate"] or p["deathDate"]: continue
    kin = [people[i] for i in p["spouseIds"]] + [x for k in PARENTS if p[k] for x in kids[p[k]]]; recent = lambda x, n: x.get("living") or (year(x["birthDate"]) or 0) >= YEAR - n
    if any(recent(x, 100) for x in kin if x is not p) or any((year(x["birthDate"]) or 0) >= YEAR - 80 for x in kids.get(p["id"], [])): warn.append(f"{p['id']}: living or not? No dates, but close family is recent. Mark them living, or give the death, even roughly (\"before 2000\")")

# ---------- words ----------
for p in people.values():
    for k in ("given", "occupation", "birthPlace", "deathPlace"): p[k] = french(p[k], k)
    p["marriage"] = "; ".join((m[1] or "") + french(m[2], "marriage") for t in p["marriage"].split(";") if (m := re.match(r"((?:about|before|after) )?(.*)", t.strip())))       # the app words these three itself
    for k in ("notes", "linkNote", "burial"):
        if p.get(k): p[k] = french(p[k]).replace("{e}", "e" if p["sex"] == "F" else "")
    if not IN_FRENCH: continue
    if p["sex"] == "F":                                                    # clerks and notes often give the masculine form; what follows "veuve" is the husband's trade
        own, *rest = re.split(r"(?=\b(?:veuve|femme|fille|épouse)\b)", p["occupation"], maxsplit=1)
        for a, b in (("cultivateur", "cultivatrice"), ("journalier", "journalière"), ("tisserand", "tisserande"), ("marchand", "marchande"), ("charbonnier", "charbonnière"), ("toilier", "toilière")): own = re.sub(rf"\b{a}\b", b, own)
        p["occupation"] = own + "".join(rest)
    p["surname"] = p["surname"].replace("(also ", "(ou ").replace("(called ", "(dite " if p["sex"] == "F" else "(dit ").replace(" in 1", " en 1")
    for k in ("birthPlace", "deathPlace"): p[k] = p[k].replace("(now ", "(aujourd'hui ")
for e in evidence.values():
    pos = e.get("positionOnImage") or ""
    if "archives.eure.fr" in f"{e.get('recordUrl')} {e.get('imageUrl')} {pos}":                      # this archive has one address per image, so a second image can be a link
        pos = re.sub(r"(?:the )?(?:image |scan )?(?<!image:)\b([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})", r"[image:\1]", re.sub(r"https://archives\.eure\.fr/images/([0-9a-f-]{36})\.jpg", r"[image:\1]", pos))
    e["positionOnImage"] = french(pos, "positionOnImage")
    for k in ("proves", "correction"): e[k] = french(e.get(k, ""))
    e["registerTitle"] = french(e.get("registerTitle", ""), "text" if e.pop("told", False) else "registerTitle")
    im = e.get("imageName") or ""; e["imageName"] = french("image " + im if im[:1].isdigit() and not re.search(r"\.\w+$", im) else im, "imageName")
    e["transcriptionFr"] = re.sub(r"\[[^\]]{12,}\]", lambda m: FR.get(m[0], m[0]), re.sub(r"\[\d{4} :\] ?", "", e.get("transcriptionFr", "")))
    if IN_FRENCH: e["commune"] = e["commune"].replace("(now ", "(aujourd'hui "); e["transcriptionFr"] = e["transcriptionFr"].replace("[blank]", "[blanc]"); e.pop("translationEn", None)      # the French reader has the original
core["stories"] = [{**s, "title": french(s["title"]), "text": french(s["text"])} for s in core["stories"]]; core["open"] = [french(o) for o in core["open"]]
if IN_FRENCH: S["events"] = [[a, b, nb(t)] for a, b, t in S["events"]]

# ---------- graves ----------
tombs = [t for g in core["graves"] for t in g["tombs"]]; mapped = {v[0] for v in json.loads(open(os.path.join(APP, "map.js"), encoding="utf-8").read().split("=", 1)[1].strip().rstrip(";"))}
for t in tombs + core["lost"]:
    t["note"] = french(t.get("note", "")); warn += [f"grave: {i} not found" for i in t.get("people", []) if i not in people]; t["people"] = [i for i in t.get("people", []) if i in people]
    if t.get("record") and t["record"] not in evidence: warn.append(f"grave: record {t['record']} not found"); t["record"] = ""
for g in core["graves"]:
    if mapped and not g.get("at") and g["place"] not in mapped and town(g["place"]) not in mapped: warn.append(f"grave: {g['place']} is not on the map. Add \"at\": [lat, lon], or the commune it belongs to under \"merged\" in the settings")
buried = {i for t in tombs if not t.get("title") for i in t["people"]}
warn += [f"{p['id']}: burial place known but missing from the graves tab" for p in people.values() if p["burial"] and p["id"] not in buried]
warn += [f"{i}: in a tomb, but without a \"burial\" text, so their card does not say where they lie" for i in sorted(buried) if not people[i]["burial"]]

# ---------- living people are not named in any text ----------
# They can be hidden in the app, so no text may name them in full: first name then surname or the other way round, under their own name or a husband's or wife's.
squash = lambda t: " " + re.sub(r"[^a-z0-9]+", " ", flat(re.sub(r"\[\?\]", "", t or ""))).strip() + " "
def forms(p):
    lasts = {squash(re.sub(r"\(.*?\)", "", s)).strip() for s in [p["surname"]] + [people[i]["surname"] for i in p["spouseIds"]]} - {""}; g = squash(re.sub(r"\(.*?\)", "", p["given"])).split()
    parts = {" ".join(g)} | ({x for x in g if len(x) > 2} if p.get("living") else set(g[:1])) - {""}
    return {f for l in lasts for x in parts if x for f in (f"{x} {l}", f"{l} {x}")}
living, dead = {}, set()
for p in people.values():
    if p.get("living"): [living.setdefault(f, name(p)) for f in forms(p)]
    else: dead |= forms(p)
texts = [(f"{p['id']}, {k}", p.get(k)) for p in people.values() if not p.get("living") for k in ("notes", "linkNote", "burial", "occupation", "marriage")]
texts += [(f"{e['id']}, {k}", e.get(k)) for e in evidence.values() for k in ("proves", "correction", "transcriptionFr", "translationEn", "registerTitle", "positionOnImage", "imageName", "photoAlt", "photoCredit")]
texts += [(f"story {s['title']}", " . ".join([s["title"], s["text"]] + [r[1] for r in s["records"]])) for s in core["stories"]] + [("open question", o) for o in core["open"]] + [("timeline event", e[2]) for e in S["events"]]
texts += [(f"grave of {t['people'][0] if t['people'] else '?'}", " . ".join([t.get("title") or "", t.get("spot") or "", t["note"]])) for t in tombs + core["lost"]] + [(f"graves, {g['place']}", g.get("name")) for g in core["graves"]]
if living:
    find, either = re.compile("(?<= )(?:" + "|".join(map(re.escape, sorted({*living, *dead}, key=len, reverse=True))) + ")(?= )"), {}
    for i, t in texts:
        for f in {m[0] for m in find.finditer(squash(t))} & set(living):
            if f in dead: either.setdefault(living[f], []).append(i)
            else: warn.append(f"{i}: names {living[f]}, who is living")
    warn += [f"{who} is living and has the name of someone dead. Check which of the two is meant in: {'; '.join(dict.fromkeys(w))}" for who, w in either.items()]
for l in core["lines"]:
    r = people.get(l["root"], {})
    if r.get("living") and set(squash(l["name"]).split()) & set(squash(r["given"]).split()): warn.append(f"line {l['key']}: its name is the first name of someone living, and is never hidden. Use the surname, or for example \"Grand-mère maternelle\"")
warn += [f"{i}: {{e}} only works in notes, burial and reason" for i, t in texts if "{e}" in (t or "")]

# ---------- photos ----------
PHOTO = re.compile(r"photos/[\w-]+\.jpe?g")
def jpeg_size(path):                                     # so the page keeps room for a photo before it loads; a phone photo can be stored on its side, with a mark that says so
    d, i, turn = open(path, "rb").read(), 2, 1
    while d[i + 1] not in (0xC0, 0xC1, 0xC2):
        n = int.from_bytes(d[i + 2:i + 4], "big")
        if d[i + 1] == 0xE1 and d[i + 4:i + 10] == b"Exif\0\0":
            t = d[i + 10:i + 2 + n]; num = lambda a, b: int.from_bytes(t[a:b], "little" if t[:2] == b"II" else "big"); at = num(4, 8)
            turn = next((num(e + 8, e + 10) for e in range(at + 2, at + 2 + 12 * num(at, at + 2), 12) if num(e, e + 2) == 0x112), 1)
        i += 2 + n
    h, w = int.from_bytes(d[i + 5:i + 7], "big"), int.from_bytes(d[i + 7:i + 9], "big"); return [h, w] if turn >= 5 else [w, h]
for e in evidence.values():
    if not e.get("photo"): continue
    path = os.path.join(APP, e["photo"])
    if not PHOTO.fullmatch(e["photo"]) or not e["photo"].isascii() or not os.path.exists(path) or open(path, "rb").read(2) != b"\xff\xd8": warn.append(f"{e['id']}: photo {e['photo']} left out. It must be a JPEG in app/photos/, named in plain letters, digits and hyphens, ending in .jpg or .jpeg"); e["photo"] = ""; continue
    e["photoSize"] = jpeg_size(path)

# ---------- the app's data, and the one-file tree ----------
veil = {i: "v-" + hashlib.sha256(i.encode()).hexdigest()[:8] for i, p in people.items() if p.get("living")}; v = lambda i: veil.get(i, i)       # ids show in addresses: those of living people say nothing
for p in people.values(): p["id"], p["fatherId"], p["motherId"], p["spouseIds"] = v(p["id"]), v(p["fatherId"]), v(p["motherId"]), [v(i) for i in p["spouseIds"]]
for x in core["stories"] + tombs + core["lost"]: x["people"] = [v(i) for i in x["people"]]
title = S.get("title") or (f"Arbre de la famille {S['family']}" if S.get("family") else "Arbre de famille")
data = {"settings": {k: S[k] for k in ("family", "region", "area", "centre", "towns", "events", "merged")} | {"title": title}, "root": v(core["root"]), "lines": [{**l, "root": v(l["root"])} for l in core["lines"]], "people": {p["id"]: p for p in people.values()}, "evidence": evidence, "open": core["open"], "aliases": core["placeAliases"], "stories": core["stories"], "graves": core["graves"], "lost": core["lost"]}
js = "window.FAMILY=" + json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";\n"
open(os.path.join(APP, "data.js"), "w", encoding="utf-8").write(js)
read = lambda n: open(os.path.join(APP, n), encoding="utf-8").read()       # one file that opens anywhere, with nothing loaded from the web
page = re.sub(r"<title>.*?</title>", lambda m: f"<title>{html.escape(title)}</title>", read("index.html"), count=1).replace('<link rel="stylesheet" href="style.css">', "<style>\n" + read("style.css") + "</style>")
inline = lambda t: PHOTO.sub(lambda m: "data:image/jpeg;base64," + base64.b64encode(open(os.path.join(APP, m[0]), "rb").read()).decode(), t)
for n in ("data.js", "map.js", "app.js"): page = page.replace(f'<script src="{n}"></script>', "<script>\n" + (inline(read(n)) if n == "data.js" else read(n)).replace("</script", "<\\/script") + "</script>")
out = title.replace("/", "-") + ".html"; open(os.path.join(os.path.dirname(R), out), "w", encoding="utf-8").write(page)
print(f"{len(people)} people, {len(seen)} in the direct tree, {len(evidence)} records -> {out}"); [print("CHECK:", w) for w in dict.fromkeys(warn)]
for k, s in dict.fromkeys(todo): print(f"NO FRENCH YET ({k}): {s}")
