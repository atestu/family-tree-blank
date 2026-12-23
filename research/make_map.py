"""Draw the village map. Run once the departments are in research/settings.json, then run build.py.
  python3 -I research/make_map.py              outlines of every commune in those departments -> app/map.js
  python3 -I research/make_map.py --missing    places of the tree that are not on the map, with today's commune when the village has merged
Only department codes and village names are sent, to the French government's open geography API.
Outside France, from an open GeoJSON of municipalities already on this computer (nothing is sent; ask the user before downloading one):
  python3 -I research/make_map.py --file outlines.geojson NAME [min_lon min_lat max_lon max_lat]      NAME is the property that holds each place's name; the box keeps one region
Draw one region only, the one around "centre" in the settings: two regions far apart make the map unreadable. Graves elsewhere get an "at".
The map is optional: without it the app lists the places and the graves."""
import json, math, os, re, sys, time, urllib.parse, urllib.request
R = os.path.dirname(os.path.abspath(__file__)); MAP = os.path.join(R, "..", "app", "map.js")
S = json.load(open(os.path.join(R, "settings.json"), encoding="utf-8")); K = math.cos(math.radians(S["centre"]["lat"]))
get = lambda path: json.load(urllib.request.urlopen(urllib.request.Request("https://geo.api.gouv.fr/" + path, headers={"User-Agent": "genealogy-research/1.0"}), timeout=60))
def thin(p, e=1.2):                                      # drop the points that do not change the outline
    if len(p) < 3: return p
    (x1, y1), (x2, y2) = p[0], p[-1]; dx, dy = x2 - x1, y2 - y1; L = math.hypot(dx, dy)
    d = [abs(dy * (x - x1) - dx * (y - y1)) / L if L else math.hypot(x - x1, y - y1) for x, y in p[1:-1]]; m = max(d); i = d.index(m) + 1
    return thin(p[:i + 1], e)[:-1] + thin(p[i:], e) if m > e else [p[0], p[-1]]
ring = lambda pts: (lambda h: [[round(x), round(y)] for x, y in thin(pts[:h + 1])[:-1] + thin(pts[h:])])(len(pts) // 2)
def outline(g): polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]; return [(p[0] * K * 1000, -p[1] * 1000) for p in max((q[0] for q in polys), key=len)]
if "--file" in sys.argv:
    a = sys.argv[sys.argv.index("--file") + 1:]; box = [float(x) for x in a[2:6]]; out = []
    for f in json.load(open(a[0], encoding="utf-8"))["features"]:
        g, n = f["geometry"], f["properties"].get(a[1])
        if not n: sys.exit(f"No property {a[1]}. There is: {', '.join(f['properties'])}")
        if not g or g["type"] not in ("Polygon", "MultiPolygon"): continue
        pts = outline(g); lon, lat = sum(p[0] for p in pts) / len(pts) / K / 1000, -sum(p[1] for p in pts) / len(pts) / 1000
        if len(box) < 4 or box[0] <= lon <= box[2] and box[1] <= lat <= box[3]: out.append([n, "", ring(pts)])
    open(MAP, "w", encoding="utf-8").write("window.VILLAGES=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"); print(f"{len(out)} places, {os.path.getsize(MAP) // 1024} KB")
elif "--missing" not in sys.argv:
    if not S["departments"]: sys.exit('Fill in "departments" in research/settings.json first, for example ["35", "22"]. Outside France, see the top of this file.')
    out = []
    for d in S["departments"]:
        for f in get(f"departements/{d}/communes?fields=nom,code&format=geojson&geometry=contour")["features"]:
            out.append([f["properties"]["nom"], d, ring(outline(f["geometry"]))])
    open(MAP, "w", encoding="utf-8").write("window.VILLAGES=" + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n")
    print(f"{len(out)} communes, {os.path.getsize(MAP) // 1024} KB"); names = {o[0] for o in out}
    for t in S["towns"]:
        if t not in names: print("town not on the map:", t)
else:
    names = {v[0] for v in json.loads(open(MAP, encoding="utf-8").read()[len("window.VILLAGES="):].rstrip().rstrip(";"))}
    F = json.loads(open(os.path.join(R, "..", "app", "data.js"), encoding="utf-8").read()[len("window.FAMILY="):].rstrip().rstrip(";").replace("<\\/", "</"))
    clean = lambda s: re.sub(r"\s*\(.*\)$|,.*$", "", re.sub(r"^(près de|near) ", "", s or "")).strip(); places = set()
    for p in F["people"].values():
        if p.get("living"): continue                     # nothing about living relatives leaves this computer, not even a village; build.py marks everyone who may be living
        places |= {clean(p["birthPlace"]), clean(p["deathPlace"])}
        if not any(F["people"][i].get("living") for i in p["spouseIds"]): places |= {clean(m[1]) for w in p["marriage"].split(";") if (m := re.match(r"[^,(]*[^,]*,\s*([^,(]+)", w.strip()))}
    places = {F["aliases"].get(n, n) for n in places} - {""}
    for n in sorted(x for x in places if x not in names and S["merged"].get(x) not in names):
        if not S["departments"]: print(n); continue        # outside France: only the list
        try: hits = [f"{h['nom']} -> {get('communes/' + h['chefLieu'] + '?fields=nom')['nom']} ({h['code'][:2]})" for h in get("communes_associees_deleguees?fields=nom,code,chefLieu&nom=" + urllib.parse.quote(n))[:4]]
        except Exception as e: hits = [f"lookup failed: {e}"]
        print(f"{n}: {'; '.join(hits) or 'not in the list of merged communes: it may have been absorbed long ago (look up the old commune), be misspelt, or lie outside the departments'}"); time.sleep(.3)
