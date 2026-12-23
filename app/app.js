"use strict";
(() => {
const F = window.FAMILY, S = F.settings, VILLAGES = window.VILLAGES || [], P = Object.setPrototypeOf(F.people, null), E = F.evidence, $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const NS = "http://www.w3.org/2000/svg";
const el = (t, a = {}, kids = []) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); [].concat(kids).forEach(k => e.append(k)); return e; };
const LINE = Object.fromEntries(F.lines.map(l => [l.key, l]));
const mix = (hex, t) => "#" + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * t + 255 * (1 - t)).toString(16).padStart(2, "0")).join("");
let hideLiving = false;

/* ---------- people ---------- */
const lineOf = {}, childrenOf = {};
for (const p of Object.values(P)) for (const k of ["fatherId", "motherId"]) if (p[k]) (childrenOf[p[k]] ??= []).push(p.id);
F.lines = F.lines.filter(l => P[l.root]); F.lines.forEach(l => { const go = i => { if (!i || lineOf[i]) return; lineOf[i] = l.key; go(P[i].fatherId); go(P[i].motherId); }; go(l.root); });
const direct = new Set(); { const go = i => { if (!i) return; direct.add(i); go(P[i].fatherId); go(P[i].motherId); }; go(F.root); }
for (const p of Object.values(P)) if (!lineOf[p.id]) { const k = [p.fatherId, p.motherId, ...p.spouseIds].map(i => lineOf[i]).find(Boolean); if (k && !p.living) lineOf[p.id] = k; }
const color = i => LINE[lineOf[i]]?.color || "#7c8aa0";
const young = p => { const b = /\d{4}/.exec(p.birthDate || ""); return !gone(p) && b && +b[0] >= new Date().getFullYear() - 100; };
const secret = p => hideLiving && (p.living || young(p));           // born less than 100 years ago with no known death: may be living
const sure = s => bare(s || "").replace(/\[\?\]/g, "").trim();                                    // is there a name at all, once the marks are gone?
const given = p => secret(p) ? "Proche" : sure(p.given) ? p.given : "?", noName = p => p.surname ? "(nom illisible)" : "(nom inconnu)", sur = p => secret(p) ? "vivant" : sure(p.surname) ? p.surname : noName(p);
const full = p => `${given(p)} ${sur(p)}`;
const year = s => { const m = /\d{4}/.exec(s || ""); return m ? +m[0] : null; };
const MON = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
/* The research files keep dates as 1888-10-16, "about 1888", "before 1894"; French is made here. */
const NEAR = { about: "vers", before: "avant", after: "après" }, FULL = /^\d{4}-\d\d-\d\d/;
const date = s => (s || "").replace(/^(about|before|after) (.*)/, (_, w, r) => `${NEAR[w]} ${FULL.test(r) ? "le " : ""}${r}`)
  .replace(/(\d{4})-(\d\d)-(\d\d)/g, (_, y, m, d) => `${+d === 1 ? "1er" : +d} ${MON[m - 1]} ${y}`).replace(/\b(\d{4})-(0[1-9]|1[0-2])\b/g, (_, y, m) => `${MON[m - 1]} ${y}`);
const when = s => (FULL.test(s) ? "le " : /^\d/.test(s || "") ? "en " : "") + date(s);
const g = (p, m) => m + (p.sex === "F" ? "e" : p.sex === "M" ? "" : "(e)");           // né, née
const de = n => /^([aeiouhàâäéèêëîïôöùûüœæ]|y(?![aeiouéèëï]))/i.test(n) ? "d'" + n : "de " + n, ofTown = n => /^Le /.test(n) ? "du " + n.slice(3) : /^Les /.test(n) ? "des " + n.slice(4) : de(n);          // d'Yves, but de Yann
const yShort = s => { const y = year(s); return !y ? "" : /^about/.test(s) ? "v. " + y : /^before/.test(s) ? "av. " + y : /^after/.test(s) ? "apr. " + y : "" + y; };
const gone = p => /^after/.test(p.deathDate) ? "" : yShort(p.deathDate);          // "after 1840" means alive in 1840, not a death date
const span = p => { if (secret(p)) return ""; const b = yShort(p.birthDate), d = gone(p); if (!d && !b && p.deathDate) return `${g(p, "vivant")} en ${year(p.deathDate)}`; const en = y => /^\d/.test(y) ? "en " + y : y; return !p.living && b && d ? `${b} – ${d}` : b ? `${g(p, "né")} ${en(b)}` : d ? `${g(p, "décédé")} ${en(d)}` : ""; };
const LINKTXT = { confirmed: "d'après un acte", family: "d'après la famille", probable: "filiation probable, non prouvée", uncertain: "filiation incertaine", unknown: "" };
const weak = p => p.parentStatus === "probable" || p.parentStatus === "uncertain";
const doubt = (...ps) => ps.some(p => p.parentStatus === "uncertain") ? " possible" : ps.some(weak) ? " probable" : "";           // after "grand-père", "fils", "sœur"
/* With living people hidden, a record that gives their date or village goes too. */
const hush = r => { if (!hideLiving) return false; const who = peopleIn[r.id] || []; return who.length > 0 && (who.every(i => secret(P[i])) || /^(birth|baptism|marriage|census|military)$/.test(r.docType) && who.some(i => secret(P[i]))); };
const wedding = p => p.spouseIds.some(i => secret(P[i])) ? [] : (p.marriage || "").split(";").map(s => s.trim()).filter(Boolean);
const byDate = d => String(year(d) || 0).padStart(4, "0") + (d || "").replace(/^\D+/, "");                 // "about 1888" sorts with 1888
const list3 = a => a.length > 2 ? a.slice(0, -1).join(", ") + " et " + a.at(-1) : a.join(" et ");
/* path[i] is the child side: how a person reaches the root of the tree */
const pathTo = (id, from = F.root) => { const seen = new Set(); let q = [[from]]; while (q.length) { const n = []; for (const w of q) { const i = w[w.length - 1]; if (i === id) return w; if (seen.has(i)) continue; seen.add(i); for (const k of ["fatherId", "motherId"]) if (P[i][k]) n.push([...w, P[i][k]]); } q = n; } return null; };
const recordsOf = p => p.evidenceIds.map(i => E[i]).filter(r => r && !hush(r)).sort((a, b) => byDate(a.date) < byDate(b.date) ? -1 : 1);
const peopleIn = {}; for (const p of Object.values(P)) for (const i of p.evidenceIds) (peopleIn[i] ??= []).push(p.id);
const parents = i => [P[i].fatherId, P[i].motherId].filter(Boolean);
const sibs = i => [...new Set(parents(i).flatMap(x => childrenOf[x]))].filter(x => x !== i);
const half = (a, b) => ["fatherId", "motherId"].some(k => P[a][k] && P[b][k] && P[a][k] !== P[b][k]);
const sibling = (i, x) => half(i, x) ? sx(x, "demi-frère", "demi-sœur", "demi-frère ou demi-sœur") : ["fatherId", "motherId"].some(k => !P[i][k] !== !P[x][k]) ? sx(x, "frère ou demi-frère", "sœur ou demi-sœur", "frère, sœur ou demi") : sx(x, "frère", "sœur", "frère ou sœur");      // one parent known for one of them only: it may be a half-brother
const btn = (id, extra = "") => `<button type="button" class="lk" data-p="${esc(id)}">${esc(full(P[id]))}</button>${extra}`;

/* ---------- tooltip ---------- */
const tip = $("#tip");
const showTip = (e, h) => { tip.innerHTML = h; tip.hidden = false; const w = tip.offsetWidth, t = tip.offsetHeight; tip.style.left = Math.max(6, Math.min(innerWidth - w - 8, e.clientX + 14)) + "px"; tip.style.top = (e.clientY + t + 24 > innerHeight ? e.clientY - t - 12 : e.clientY + 16) + "px"; };
const hideTip = () => { tip.hidden = true; };

/* ---------- pan and zoom, shared by the fan and the map ---------- */
function panZoom(svg, apply, view, min, max) {
  const box = () => svg.getBoundingClientRect(); let from = null, moved = false; const pts = new Map(); let pinch = 0;
  const zoomAt = (x, y, f) => { const k = Math.max(min, Math.min(max, view.k * f)); view.x = x - (x - view.x) * k / view.k; view.y = y - (y - view.y) * k / view.k; view.k = k; apply(); };
  svg.addEventListener("wheel", e => { e.preventDefault(); const b = box(); svg.classList.add("live"); zoomAt(e.clientX - b.left, e.clientY - b.top, Math.exp(-e.deltaY * (e.ctrlKey ? .012 : .0022))); }, { passive: false });
  svg.addEventListener("pointerdown", e => { pts.set(e.pointerId, e); from = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y }; moved = false; });
  addEventListener("pointermove", e => {
    if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, e);
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), r = box(); if (pinch) zoomAt((a.clientX + b.clientX) / 2 - r.left, (a.clientY + b.clientY) / 2 - r.top, d / pinch); pinch = d; moved = true; return; }
    const dx = e.clientX - from.x, dy = e.clientY - from.y; if (!moved && Math.hypot(dx, dy) < 5) return;
    moved = true; svg.classList.add("drag"); hideTip(); view.x = from.vx + dx; view.y = from.vy + dy; apply();
  });
  const up = e => { pts.delete(e.pointerId); pinch = 0; svg.classList.remove("drag"); if (pts.size) { const a = [...pts.values()][0]; from = { x: a.clientX, y: a.clientY, vx: view.x, vy: view.y }; } };
  addEventListener("pointerup", up); addEventListener("pointercancel", up);
  svg.addEventListener("click", e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
  return f => { svg.classList.remove("live"); const b = box(); zoomAt(b.width / 2, b.height / 2, f); };
}

/* ---------- fan chart ---------- */
const fan = $("#fan"), fv = { x: 0, y: 0, k: 1 };
let base = F.root, gens = 0, chosen = null, layer, extent = 0;
const R0 = 76, RING = [0, 74, 78], OUT = 142;                       // ring thickness: names run along the arc, then outwards
const ringEnd = g => { let r = R0; for (let i = 1; i <= g; i++) r += RING[i] || OUT; return r; };
const depth = i => !i ? 0 : 1 + Math.max(depth(P[i].fatherId), depth(P[i].motherId));
const cx = document.createElement("canvas").getContext("2d");
const wide = (t, size, fam) => { cx.font = `${size}px ${fam}`; return cx.measureText(t).width; };
const NAME = getComputedStyle(document.documentElement).getPropertyValue("--name"), UI = getComputedStyle(document.documentElement).getPropertyValue("--ui");
const fit = (opts, max, size) => { for (const o of opts) if (wide(o, size, NAME) <= max) return o; let s = opts[opts.length - 1]; while (s.length > 2 && wide(s + "…", size, NAME) > max) s = s.slice(0, -1); return s + "…"; };
const brevity = p => secret(p) || bare(p.surname || "") ? [] : ["(nom ?)", "?"];             // an unknown surname, where there is no room to say so
const short = (p, max, size) => [span(p), gone(p) && !secret(p) ? "† " + gone(p) : ""].find(t => t && wide(t, size, UI) <= max) || "";       // dates that do not fit are left to the card, never cut
const pt = (r, a) => [r * Math.cos(a), -r * Math.sin(a)];
const sector = (r1, r2, a1, a2) => { const [x1, y1] = pt(r1, a1), [x2, y2] = pt(r2, a1), [x3, y3] = pt(r2, a2), [x4, y4] = pt(r1, a2), b = a1 - a2 > Math.PI ? 1 : 0; return `M${x1} ${y1}L${x2} ${y2}A${r2} ${r2} 0 ${b} 1 ${x3} ${y3}L${x4} ${y4}A${r1} ${r1} 0 ${b} 0 ${x1} ${y1}Z`; };
/* Each branch gets room for the ancestors it really has, so deep lines stay readable. */
const share = (i, g) => i && g === 2 ? Math.max(leaves(i, g), whole * .15) : leaves(i, g);
let whole = 1;                                                      // no grandparent gets less than about a seventh of the fan
const leaves = (i, g) => { if (!i) return .42; if (g >= gens) return 1; const { fatherId: f, motherId: m } = P[i]; return !f && !m ? 1 : Math.max(1, share(f, g + 1) + share(m, g + 1)); };

function drawFan() {
  fan.replaceChildren(); layer = el("g", { class: "g" });
  const defs = el("defs"); fan.append(defs, layer);
  const hatch = c => { const id = "h" + c.slice(1); if (!defs.querySelector("#" + id)) defs.append(el("pattern", { id, width: 9, height: 9, patternUnits: "userSpaceOnUse", patternTransform: "rotate(45)" }, [el("rect", { width: 9, height: 9, fill: mix(c, .46) }), el("rect", { width: 3.4, height: 9, fill: "#fff" })])); return `url(#${id})`; };
  let n = 0;
  const cell = (id, g, a1, a2, link) => {
    const p = P[id], r1 = g ? ringEnd(g - 1) : 0, r2 = ringEnd(g), c = color(id), G = el("g", { class: "cell", tabindex: 0, role: "button", "data-id": id, "aria-label": `${full(p)}${span(p) ? ", " + span(p) : ""}${link ? ", " + LINKTXT[link] : ""}` });
    const tint = !lineOf[id] ? "#dfe6eb" : mix(c, Math.max(.24, .52 - g * .035));
    const weakLink = link === "probable" || link === "uncertain";
    G.append(el("path", { class: "s", d: g ? sector(r1, r2, a1, a2) : `M${-r2} 0A${r2} ${r2} 0 0 1 ${r2} 0Z`, fill: tint }));
    if (weakLink) G.append(el("path", { d: sector(r1 + 1, r1 + 15, a1 - .004, a2 + .004), fill: hatch(c), "pointer-events": "none" }));
    const mid = (a1 + a2) / 2, rm = (r1 + r2) / 2, arc = (a1 - a2) * rm;
    if (!g) {
      G.append(el("text", { class: "n", y: -34, "font-size": 23 }, fit([given(p), given(p).split(" ")[0]], 2 * r2 - 30, 23)), el("text", { class: "n", y: -13, "font-size": 20 }, fit([sur(p)], 2 * r2 - 14, 20)));
    } else if (g < 3) {
      const id2 = "a" + n++, rows = [[fit([given(p), given(p).split(" ").slice(0, 2).join(" "), given(p).split(" ")[0]], arc - 26, 20), "n", 20], [fit([sur(p), ...brevity(p)], arc - 20, 21), "n", 21], [short(p, arc - 12, 13), "y", 13]].filter(r => r[0]);
      rows.forEach(([t, k, s], j) => { const r = rm + (rows.length - 1) * 11 - j * 22 - 6 + (weakLink ? 5 : 0), [x1, y1] = pt(r, a1), [x2, y2] = pt(r, a2); defs.append(el("path", { id: id2 + j, d: `M${x1} ${y1}A${r} ${r} 0 0 1 ${x2} ${y2}` })); G.append(el("text", { class: k, "font-size": s }, el("textPath", { href: "#" + id2 + j, startOffset: "50%" }, t))); });
    } else {
      const w = r2 - r1 - (weakLink ? 32 : 18), tall = (a1 - a2) * (r1 + 24), flip = mid > Math.PI / 2, [x, y] = pt(rm + (weakLink ? 7 : 0), mid), deg = -mid * 180 / Math.PI + (flip ? 180 : 0), first = given(p).split(" ");
      const rows = [[fit([given(p), first.slice(0, 2).join(" "), first[0]], w, 17), "n", 17, 18], [fit([sur(p), ...brevity(p)], w, 18), "n", 18, 18], [short(p, w, 12), "y", 12, 15]].filter(r => r[0]);
      if (tall < 50 && rows.length > 2) rows.pop();
      if (tall < 34 && rows.length > 1) rows.splice(0, 2, [fit([given(p) + " " + sur(p), first[0] + " " + sur(p), sur(p)], w, 15), "n", 15, 16]);
      const h = rows.reduce((s, r) => s + r[3], 0), T = el("g", { transform: `translate(${x} ${y}) rotate(${deg})` }); let yy = -h / 2;
      if (tall > 13) rows.forEach(([t, k, s, lh]) => { yy += lh; T.append(el("text", { class: k, "font-size": s, y: yy - lh * .24 }, t)); });
      G.append(T);
    }
    layer.append(G);
    if (g >= gens) return;
    const { fatherId: f, motherId: m } = p; if (!f && !m) return;
    const wf = share(f, g + 1), wm = share(m, g + 1), cut = a1 - (a1 - a2) * wf / (wf + wm);
    for (const [q, b1, b2] of [[f, a1, cut], [m, cut, a2]]) if (q) cell(q, g + 1, b1, b2, p.parentStatus); else layer.append(el("path", { class: "blank", d: sector(ringEnd(g) + 4, ringEnd(g + 1) - 4, b1 - .006, b2 + .006) }));
  };
  whole = 1; whole = leaves(base, 0); cell(base, 0, Math.PI, 0, ""); extent = ringEnd(Math.min(gens, depth(base) - 1)); mark(); applyFan();      // start from the view on screen, so a new tree never flashes at full size
}
const applyFan = () => { layer.style.transform = `translate(${fv.x}px,${fv.y}px) scale(${fv.k})`; };
function fitFan() {
  const b = fan.getBoundingClientRect(); if (!b.width) return; fan.classList.remove("live");
  const w = b.width - ($("#panel").hidden || innerWidth < 900 ? 0 : 410), h = b.height;
  const small = innerWidth <= 720 || innerHeight <= 480, side = small ? 16 : 40, top = small ? 8 : 60, foot = small ? 10 : 18;      // phones have no room to spare, and their controls sit outside the half-circle
  fv.k = Math.min((w - side) / (2 * extent), (h - top - foot) / extent); fv.x = w / 2; fv.y = Math.min(h - foot, h / 2 + (extent * fv.k + top - foot) / 2 + (small ? 0 : 5)); applyFan();
}
function mark() {
  const way = chosen && pathTo(chosen, base), on = new Set(way || []);
  layer.querySelectorAll(".cell").forEach(c => { c.classList.toggle("on", on.has(c.dataset.id)); c.classList.toggle("off", !!focusLine && lineOf[c.dataset.id] !== focusLine); });
}
let focusLine = "";
function setGens() {
  const max = depth(base) - 1, s = $("#gens"), keep = +s.value; s.replaceChildren(); for (let i = 1; i <= max; i++) s.add(new Option(i === max ? `${i + 1} (toutes)` : i + 1, i));
  gens = !gens || gens > max ? max : keep && keep <= max ? keep : max; s.value = gens; s.disabled = max < 2; s.hidden = $("label[for=gens]").hidden = max < 1;
}
function rebase(id) { base = id; gens = 0; setGens(); $("#home").hidden = base === F.root; nameHome(); drawFan(); fitFan(); }
const nameHome = () => { $("#home").textContent = secret(P[F.root]) ? "Revenir à l'arbre entier" : `Revenir à ${calls(F.root)}`; };

/* ---------- person panel ---------- */
/* Two parents of one child are a couple only when a record or the family says so (spouseIds). */
const wed2 = (a, b) => P[a].spouseIds.includes(b) || P[b].spouseIds.includes(a), ours = (a, b) => (childrenOf[a] || []).filter(k => parents(k).includes(b)).length;
const matesOf = i => [...new Set([down[i] && parents(down[i]).find(x => x !== i), ...P[i].spouseIds, ...(childrenOf[i] || []).flatMap(k => parents(k).filter(x => x !== i))].filter(Boolean))];
const panel = $("#panel");
function openPerson(id, silent) {
  const p = P[id]; if (!p) return closePanel(true); const was = panel.hidden; chosen = id; mark();
  const way = pathTo(id), kids = childrenOf[id] || [], recs = recordsOf(p);
  const at = (d, pl) => esc([date(d), pl].filter(Boolean).join(", "));
  let h = `<button type="button" class="x" id="close" aria-label="Fermer">×</button><h1 tabindex="-1">${esc(full(p))}</h1>`;
  if (secret(p)) h += `<p class="muted">Les informations sur les proches vivants sont masquées.</p>`;
  else {
    const f = []; if (p.birthDate || p.birthPlace) f.push(["Naissance", at(p.birthDate, p.birthPlace)]); if (wedding(p).length) f.push([wedding(p).length > 1 ? "Mariages" : "Mariage", wedding(p).map(m => esc(date(m))).join("<br>")]); if (p.deathDate || p.deathPlace) f.push(/^after/.test(p.deathDate) ? ["Encore en vie", esc(when(p.deathDate.replace(/^after /, "")))] : ["Décès", at(p.deathDate, p.deathPlace)]); if (p.burial) f.push(["Sépulture", esc(p.burial) + (graveOf[id] ? `<br><a href="#graves/${encodeURIComponent(graveOf[id].place)}/${encodeURIComponent(id)}">${graveOf[id].tombs.some(t => t.people.includes(id) && !t.title && photoOf(t)) ? "Voir la photo de la tombe" : graveOf[id].old ? "Voir le lieu" : "Voir le cimetière"}</a>` : "")]); if (p.occupation) f.push(["Métier", esc(p.occupation)]);
    h += `<dl class="facts">${f.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`;
    if (p.notes) h += `<p>${esc(p.notes)}</p>`;
  }
  const par = parents(id);
  h += `<h2>Famille</h2><ul class="plain">`;
  h += par.length ? par.map(x => `<li>${btn(x)} <span class="muted small">${[x === p.fatherId ? "père" : "mère", esc(LINKTXT[p.parentStatus])].filter(Boolean).join(", ")}</span></li>`).join("") : `<li class="muted">Parents pas encore trouvés</li>`;
  matesOf(id).forEach(x => { h += `<li>${btn(x)} <span class="muted small">${wed2(id, x) ? sx(x, "époux", "épouse", "conjoint") : `${sx(x, "père", "mère", "parent")} de ${ours(id, x) > 1 ? "ses enfants" : "son enfant"}`}</span></li>`; });
  kids.forEach(x => { h += `<li>${btn(x)} <span class="muted small">${sx(x, "fils", "fille", "enfant")}</span></li>`; });
  sibs(id).forEach(x => { h += `<li>${btn(x)} <span class="muted small">${sibling(id, x)}</span></li>`; });
  h += `</ul>`;
  if (p.linkNote && !secret(p)) h += `<p class="flag small">${esc(p.linkNote)}</p>`;
  if (par.length && direct.has(id) && id !== base) h += `<p><button type="button" id="recentre">N'afficher que ses ancêtres</button></p>`;
  if (way && way.length > 1) {
    const soft = way.slice(0, -1).filter(i => weak(P[i]));
    h += `<h2>La lignée jusqu'à ${secret(P[F.root]) ? "aujourd'hui" : esc(given(P[F.root]))}</h2>`;
    if (soft.length) h += `<p class="flag small">Cette lignée repose sur ${soft.length === 1 ? `un lien ${P[soft[0]].parentStatus === "uncertain" ? "incertain" : "probable"}, non prouvé` : `${soft.length} liens ${soft.every(i => P[i].parentStatus === "probable") ? "probables" : soft.some(i => P[i].parentStatus === "probable") ? "probables ou incertains" : "incertains"}, non prouvés`} : ${soft.map(i => `les parents ${esc(ofWho(i, full(P[i])))}`).join(" ; ")}.</p>`;
    h += `<ol class="chain">${[...way].reverse().map((i, j, a) => `<li class="${a[j + 1] && weak(P[a[j + 1]]) ? "weak" : ""}">${i === id ? esc(full(P[i])) : btn(i)} <span class="muted small">${esc(span(P[i]))}</span></li>`).join("")}</ol>`;
  }
  if (!secret(p)) h += `<h2>${recs.length ? `Documents (${recs.length})` : "Documents"}</h2>`;
  if (!secret(p)) h += recs.length ? `<ul class="plain">${recs.map(r => `<li><a href="#records/${encodeURIComponent(r.id)}">${esc(recTitle(r))}</a> <span class="muted small">${esc(date(r.date))}</span></li>`).join("")}</ul>` : `<p class="muted">${p.living ? "Informations données par la famille. Aucune recherche n'est faite sur les proches vivants." : /fichier public des décès/.test(p.notes) ? "Fichier public des décès seulement. Les actes de naissance de ces années ne sont pas encore consultables." : "Aucun document lu pour l'instant."}</p>`;
  panel.innerHTML = h; panel.style.setProperty("--c", lineOf[id] ? color(id) : "#9fb0c4"); panel.hidden = false; panel.scrollTop = 0;
  if (was && tab === "tree") fitFan(); if (!silent && !walking()) $("#close").focus({ preventScroll: true });
}
function closePanel(quiet) { if (panel.hidden) return; panel.hidden = true; const id = chosen; chosen = null; mark(); if (tab === "tree") { fitFan(); if (!quiet) layer.querySelector(`[data-id="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); } }

/* ---------- records ---------- */
const KIND = { birth: "Naissance", marriage: "Mariage", death: "Décès", baptism: "Baptême", burial: "Inhumation", grave: "Sépulture", notice: "Avis de décès", census: "Recensement", "decennial table": "Table décennale", military: "Fiche militaire", migration: "Migration", land: "Terres et impôts", will: "Testament ou succession", memorial: "Monument", family: "Écrit de famille", press: "Article de journal", other: "Autre document" };
const recTitle = r => [KIND[r.docType] || "Document", r.commune].filter(Boolean).join(", ");
const CHECK = { confirmed: "Lu deux fois, séparément, avec le même résultat", misread: "Corrigé après une seconde lecture", unsure: "Seconde lecture incertaine", not_found: "Document non retrouvé à la seconde lecture" };
const scans = h => h.replace(/\[image:([0-9a-f-]{36})\]/g, '<a href="https://archives.eure.fr/images/$1.jpg" target="_blank" rel="noopener noreferrer">une autre image</a>');       // acts that run over two scans
const rf = { q: "", kind: "", line: "" };
function drawRecords(focusId) {
  const v = $("#view-records"), kinds = [...new Set(Object.values(E).map(r => r.docType))].sort();
  if (!v.firstChild) {
    v.innerHTML = `<h1>Documents</h1>${Object.values(E).some(r => r.docType !== "family") ? "<p>Tout ce que la famille n'a pas raconté vient de ces documents. Les textes sont recopiés tels qu'ils ont été écrits, orthographe comprise ; [?] signale un mot illisible ou incertain.</p>" : ""}
    <div class="filters"><label class="sr" for="rq">Filtrer les documents</label><input id="rq" type="search" placeholder="Filtrer par nom, village ou mot">
    <label class="sr" for="rk">Type de document</label><select id="rk"><option value="">Tous les types</option>${kinds.map(k => `<option value="${esc(k)}">${esc(KIND[k] || k)}</option>`).join("")}</select>
    <label class="sr" for="rl">Branche</label><select id="rl"><option value="">Toutes les branches</option>${F.lines.map(l => `<option value="${l.key}">${esc(l.name)}</option>`).join("")}</select><span id="rn" class="muted" role="status"></span></div><div id="rlist"></div>`;
    $("#rq").oninput = e => { rf.q = e.target.value; list(); }; $("#rk").onchange = e => { rf.kind = e.target.value; list(); }; $("#rl").onchange = e => { rf.line = e.target.value; list(); };
  }
  if (focusId) { rf.q = rf.kind = rf.line = ""; $("#rq").value = $("#rk").value = $("#rl").value = ""; }
  v.querySelector(".filters").hidden = !kinds.length; list(focusId);
}
const branchOf = r => (peopleIn[r.id] || []).map(i => lineOf[i]).find(Boolean) || "";
function list(focusId) {
  const q = plain(rf.q), all = Object.values(E).filter(r => !hush(r)), rs = all.filter(r => (!rf.kind || r.docType === rf.kind) && (!rf.line || branchOf(r) === rf.line) && (!q || plain([recTitle(r), r.date, r.transcriptionFr, r.proves, ...(peopleIn[r.id] || []).map(i => full(P[i]))].join(" ")).includes(q))).sort((a, b) => byDate(a.date) < byDate(b.date) ? 1 : -1);
  $("#rn").textContent = `${rs.length} ${rs.length < 2 ? "document" : "documents"}`;
  $("#rlist").innerHTML = rs.map(r => {
    const url = /^https?:\/\//.test(r.imageUrl || "") ? r.imageUrl : /^https?:\/\//.test(r.recordUrl || "") ? r.recordUrl : "", where = [esc(r.registerTitle || ""), scans(esc(r.positionOnImage || "")), esc(r.imageName || "")].filter(Boolean).join(", "), isScan = url && url === r.imageUrl;
    return `<article class="rec${r.id === focusId ? " hit" : ""}" id="r-${esc(r.id)}" style="--c:${LINE[branchOf(r)]?.color || "#9fb0c4"}"><header><h2>${esc(recTitle(r))}</h2><span class="when">${esc(date(r.date))}</span></header>
    <p>${esc(r.proves)}</p>${r.transcriptionFr ? `<blockquote>${esc(r.transcriptionFr)}</blockquote>` : ""}${r.translationEn ? `<p class="small">${esc(r.translationEn)}</p>` : ""}${r.photo ? `<figure><img src="${esc(r.photo)}" alt="${esc(r.photoAlt || "Photo de la page manuscrite")}" loading="lazy">${r.photoCredit ? `<figcaption class="muted small">${esc(r.photoCredit)}</figcaption>` : ""}</figure>` : ""}
    ${r.correction ? `<p class="flag small">${esc(r.correction)}</p>` : ""}<p class="who">${(peopleIn[r.id] || []).map(i => btn(i)).join("")}</p>
    <p class="muted small">${esc(CHECK[r.check] || (r.docType === "family" ? "Confié par la famille" : "Lu une seule fois"))}${r.legibility && r.legibility !== "clear" ? ". Passages difficiles à lire" : ""}.${where ? ` ${cap(where)}.` : ""}
    ${url ? `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${/^(other|grave|notice|military|memorial)$/.test(r.docType) ? "Ouvrir la page" : isScan ? "Voir la page numérisée" : "Ouvrir le registre"}</a>` : ""}</p></article>`;
  }).join("") || `<p>${all.length ? `Aucun document ne correspond. Effacez le filtre pour voir ${all.length > 1 ? `les ${all.length} documents` : "le document"}.` : Object.keys(E).length ? "Les documents sur les proches vivants sont masqués." : "Aucun document pour l'instant."}</p>`;
  if (focusId) document.getElementById("r-" + focusId)?.scrollIntoView({ block: "start" });
}

/* ---------- timeline ---------- */
const EVENTS = S.events;                                             // [from, to, sentence], from the settings
function drawTimeline() {
  const ps = [...direct].map(i => P[i]).filter(p => year(p.birthDate) || year(p.deathDate)).filter(p => !secret(p)).sort((a, b) => (year(a.birthDate) || year(a.deathDate) - 60) - (year(b.birthDate) || year(b.deathDate) - 60));
  if (!ps.length) { $("#view-timeline").innerHTML = "<h1>Chronologie</h1><p>Aucune date à afficher pour l'instant.</p>"; return; }
  const now = new Date().getFullYear(), lo = Math.floor((Math.min(...ps.map(p => year(p.birthDate) || year(p.deathDate))) - 4) / 10) * 10, hi = now + 8, x = y => (y - lo) / (hi - lo) * 100;
  const step = innerWidth < 720 ? 100 : 25, ticks = []; for (let y = Math.ceil(lo / step) * step; y <= now; y += step) ticks.push(y);
  const lost = [...direct].length - ps.length;
  const phone = small.matches, fs = phone ? .88 * parseFloat(getComputedStyle($("#view-timeline")).fontSize) : 12.5, lane = Math.min(1120, innerWidth - (phone ? 32 : 80)) - (phone ? 12 : 262);               // width of the bars, to know on which side of a bar its dates fit
  const beside = (from, to, text) => { const w = (wide(text, fs, '"Avenir Next", Avenir, "Segoe UI", system-ui, sans-serif') + 14) / lane * 100; return to + w <= 100 ? `left:calc(${to}% + 5px)` : from - w >= 0 ? `right:${100 - from + .5}%` : "right:0"; };
  $("#view-timeline").innerHTML = `<h1>Chronologie</h1><p>${many(ps.length)} en ligne directe${ps.length > 1 ? ", de la plus ancienne à la plus récente" : ""}.${ps.some(p => !p.living && !gone(p)) ? " Une barre qui s'estompe signifie que le décès n'a pas encore été trouvé." : ""}${lost > 0 ? ` ${lost} ${lost < 2 ? "autre personne n'a" : "autres n'ont"} pas de date connue${hideLiving ? lost < 2 ? " ou est masquée" : " ou sont masquées" : ""}.` : ""}</p>
  <ul class="evs">${EVENTS.filter(e => e[1] > lo).map(e => `<li class="muted">${esc(e[2])}</li>`).join("")}</ul>
  <div class="tl"><div class="plot" aria-hidden="true">${EVENTS.filter(e => e[1] > lo).map(e => `<div class="ev" style="left:${x(e[0])}%;width:${x(e[1]) - x(e[0])}%"></div>`).join("")}<div class="grid">${ticks.map(t => `<i style="left:${x(t)}%"></i>`).join("")}</div></div>
  <div class="axis" aria-hidden="true"><div class="plot">${ticks.map(t => `<span style="left:${x(t)}%">${t}</span>`).join("")}</div></div>
  ${ps.map(p => { const b = year(p.birthDate), d = year(p.deathDate), a = b || d - 1, open = !p.living && (!d || /^after/.test(p.deathDate)), z = p.living ? now : open ? Math.min(Math.max(b ? b + 30 : 0, d ? d + 12 : 0), now) : d; return `<button type="button" class="row" data-p="${esc(p.id)}" style="--c:${color(p.id)}" aria-label="${esc(full(p) + ", " + span(p))}"><b>${esc(full(p))}</b><span class="lane"><span class="life${open ? " open" : ""}" style="left:${x(a)}%;width:${x(z) - x(a)}%"></span><span class="yr" style="${beside(x(a), x(z), span(p))}">${esc(span(p))}</span></span></button>`; }).join("")}</div>`;
}

/* ---------- places ---------- */
/* Villages that have since merged are drawn inside today's commune. */
const NOW = S.merged;
const official = s => { s = (s || "").replace(/^(près de|near) |^(en|au|aux) (?=\p{Lu})/u, ""); if (F.aliases[s]) return F.aliases[s]; s = s.replace(/\s*\(.*\)$/, "").replace(/,.*$/, "").trim(); if (/non trouvé|inconnu|not found|unknown/i.test(s)) return ""; s = F.aliases[s] || s; return s; };
const respelt = n => fold(n).replace(/ /g, "") === fold(NOW[n]).replace(/ /g, "");             // the same village under an older spelling
const spots = {}, events = n => `${n} ${n < 2 ? "événement" : "événements"}`;
function gather() {
  for (const k in spots) delete spots[k];
  const add = (pl, id, what, d) => { const n = official(pl); if (!n) return; const s = spots[n] ??= { name: n, items: [] }; if (!s.items.some(i => i.id === id && i.what === what && (i.d === d || !/^recensé/.test(what)))) s.items.push({ id, what, d }); };
  for (const p of Object.values(P)) { if (secret(p)) continue; if (p.birthPlace && !/^(près de|near) /.test(p.birthPlace)) add(p.birthPlace, p.id, g(p, "né"), p.birthDate); if (p.deathPlace) add(p.deathPlace, p.id, g(p, "décédé"), p.deathDate); wedding(p).forEach(w => { const m = /^([^,(]*)[^,]*,\s*([^,(]+(?:\([^)]*\))?)/.exec(w); if (m) add(m[2].trim(), p.id, g(p, "marié"), m[1].trim()); }); }
  for (const r of Object.values(E)) if (r.docType === "census" && !hush(r)) (peopleIn[r.id] || []).forEach(i => { if (!secret(P[i])) add(r.commune, i, g(P[i], "recensé"), r.date); });
}
const mv = { x: 0, y: 0, k: 1 }; let mapLayer, mapZoom, picked = "";
function drawPlaces() {
  gather(); const v = $("#view-places"), geo = {}; VILLAGES.forEach(([n, , ring]) => { geo[n] ??= ring; });       // when two departments share a village name, the first one listed in the settings wins
  const d = r => "M" + r.map(p => p.join(" ")).join("L") + "Z", shown = [];                 // one shape per commune of today, with the villages it has absorbed
  Object.values(spots).forEach(s => { const n = NOW[s.name] || s.name; if (!geo[n]) return; let c = shown.find(x => x.name === n); if (!c) shown.push(c = { name: n, items: [] }); c.items.push(...s.items); s.at = 1; });
  v.innerHTML = `<svg id="map" role="group" aria-label="Carte des villages de la famille"></svg><div class="side" id="side"></div>`;
  if (!shown.length) { v.classList.add("nomap"); mapLayer = el("g"); $("#map").remove(); side(); return; } v.classList.remove("nomap");
  const svg = $("#map"); mapLayer = el("g"); svg.append(mapLayer); mapLayer.append(el("path", { class: "land", d: VILLAGES.map(x => d(x[2])).join("") }));
  const mid = r => { const xs = r.map(p => p[0]), ys = r.map(p => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; };
  shown.forEach(s => { const ring = geo[s.name], tally = {}; s.items.forEach(i => { const l = lineOf[i.id]; if (l) tally[l] = (tally[l] || 0) + 1; }); const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0]; s.c = LINE[top]?.color || "#7c8aa0"; s.at = mid(ring);
    mapLayer.append(el("path", { class: "v", d: d(ring), fill: s.c, "fill-opacity": Math.min(.95, .4 + s.items.length * .06), tabindex: 0, role: "button", "data-v": s.name, "aria-label": `${s.name}, ${events(s.items.length)}` })); });
  shown.sort((a, b) => b.items.length - a.items.length).forEach(s => mapLayer.append(el("text", { x: s.at[0], y: s.at[1], "data-n": s.items.length, "data-w": s.name.length }, s.name)));
  const apply = () => { mapLayer.setAttribute("transform", `translate(${mv.x} ${mv.y}) scale(${mv.k})`); label(); };
  const label = () => { const used = []; mapLayer.querySelectorAll("text").forEach(t => { const fs = 16 / mv.k, w = t.dataset.w * fs * .5, X = +t.getAttribute("x"), Y = +t.getAttribute("y"), b = [X - w / 2, Y - fs, X + w / 2, Y + fs * .4], hit = used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]); t.style.display = hit ? "none" : ""; if (!hit) used.push(b); t.setAttribute("font-size", fs); t.setAttribute("stroke-width", 4 / mv.k); }); };
    const b = svg.getBoundingClientRect(), xs = shown.map(s => s.at[0]), ys = shown.map(s => s.at[1]), x1 = Math.min(...xs) - 45, x2 = Math.max(...xs) + 45, y1 = Math.min(...ys) - 45, y2 = Math.max(...ys) + 45;
  mv.k = Math.min(b.width / (x2 - x1), b.height / (y2 - y1), 4); mv.x = b.width / 2 - (x1 + x2) / 2 * mv.k; mv.y = b.height / 2 - (y1 + y2) / 2 * mv.k; mapZoom = panZoom(svg, apply, mv, Math.min(.2, mv.k), 12); apply();
  svg.addEventListener("click", e => { const n = e.target.closest?.("[data-v]")?.dataset.v; if (n) location.hash = "places/" + encodeURIComponent(n); });
  svg.addEventListener("keydown", e => { const n = e.target.dataset?.v; if (n && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); location.hash = "places/" + encodeURIComponent(n); } });
  svg.addEventListener("pointermove", e => { const n = e.target.dataset?.v; if (n) showTip(e, `<b>${esc(n)}</b>${events(shown.find(s => s.name === n).items.length)}`); else hideTip(); }); svg.addEventListener("pointerleave", hideTip);
  side();
}
function side() {
  const box = $("#side"), subs = Object.values(spots).filter(t => NOW[t.name] === picked), s = spots[picked] || (subs.length ? { name: picked, items: [] } : null); if (!box) return;
  document.querySelectorAll("#map .v").forEach(v => v.classList.toggle("sel", v.dataset.v === (NOW[picked] || picked)));
  if (!s) { const l = Object.values(spots).sort((a, b) => b.items.length - a.items.length || a.name.localeCompare(b.name, "fr")); box.innerHTML = `<h2>${l.length ? many(l.length, "lieu").replace("lieus", "lieux") : "Aucun lieu pour l'instant"}</h2><p class="muted"${l.some(x => x.at) ? "" : " hidden"}>Un village prend la couleur de la branche qu'on y trouve le plus. Plus il est foncé, plus il compte d'événements.</p><ul class="plain">${l.map(x => `<li><a href="#places/${encodeURIComponent(x.name)}">${esc(x.name)}</a> <span class="muted small">${x.items.length}${x.at || !l.some(y => y.at) ? "" : ", hors de la carte"}</span></li>`).join("")}</ul>`; return; }
  const list = x => `<ul class="plain">${x.items.sort((a, b) => (year(a.d) || 0) - (year(b.d) || 0)).map(i => `<li style="--c:${color(i.id)}"><span class="dot"></span>${btn(i.id)} <span class="muted small">${esc(i.what)} ${esc(when(i.d))}</span></li>`).join("")}</ul>`;
  box.innerHTML = `<p style="margin-top:0"><a href="#places">Tous les lieux</a></p><h2>${esc(s.name)}</h2>${NOW[s.name] && !respelt(s.name) ? `<p class="muted small">Fait aujourd'hui partie ${esc(ofTown(NOW[s.name]))}${VILLAGES.some(v => v[0] === NOW[s.name]) ? ", dont le contour est affiché" : ""}.</p>` : ""}${s.items.length ? list(s) : ""}${subs.filter(t => !respelt(t.name)).map(t => `<h3>${esc(t.name)}</h3><p class="muted small">Village aujourd'hui rattaché ${esc(at(s.name))}.</p>${list(t)}`).join("")}${subs.filter(t => respelt(t.name)).map(list).join("")}`; box.scrollTop = 0;
}

/* ---------- graves ---------- */
const graveOf = {}; F.graves.forEach(c => c.tombs.forEach(t => { if (!t.title) t.people.forEach(i => { graveOf[i] = c; }); }));
const plot = c => "g-" + F.graves.indexOf(c), photoOf = t => E[t.record]?.photo && /^(grave|memorial)$/.test(E[t.record].docType) && !hush(E[t.record]) && E[t.record];         // a notebook page is not a photo of the grave
let grave = "", atGrave = "", graveW = 0; const graveTop = () => ["#view-graves", ".gmap", ".glist"].forEach(s => $(s)?.scrollTo(0, 0));
function drawGraves(place = "", who = "", quiet = false) {
  const v = $("#view-graves"), firstAt = c => F.graves.findIndex(x => x.place === c.place), known = F.graves.filter(c => !c.old).sort((a, b) => firstAt(a) - firstAt(b)), old = F.graves.filter(c => c.old), tombs = known.flatMap(c => c.tombs).filter(t => !t.title), photos = known.flatMap(c => c.tombs).filter(photoOf).length;
  const names = t => t.people.map(i => `<li data-i="${esc(i)}">${btn(i)} <span class="muted nw">${esc(span(P[i]))}</span></li>`).join(""), act = t => t.record && !hush(E[t.record]) ? `<a href="#records/${encodeURIComponent(t.record)}">Lire le document</a>` : "";
  const tomb = t => { const r = photoOf(t); return `<article class="tomb${t.title ? " stele" : ""}" tabindex="-1">${t.title ? `<h3>${esc(t.title)}</h3>` : ""}<ul class="plain">${names(t)}</ul>${t.spot ? `<p>${esc(t.spot)}</p>` : ""}${t.note ? `<p>${esc(t.note)}</p>` : ""}
    ${r ? `<figure><img src="${esc(r.photo)}" alt="${esc(r.photoAlt)}"${r.photoSize ? ` style="aspect-ratio:${r.photoSize.join("/")};width:min(100%,${(74 * r.photoSize[0] / r.photoSize[1]).toFixed(1)}vh)"` : ""}><figcaption class="muted small">${esc(r.photoCredit)}</figcaption></figure>` : `<p class="nophoto">Pas encore de photo${t.title ? "" : " de cette tombe"}.</p>`}${act(t) ? `<p>${act(t)}</p>` : ""}</article>`; };
  v.classList.toggle("bare", !F.graves.length && !F.lost.length);
  if (!v.firstChild) {
    v.innerHTML = `<div class="gmap"><h1>Où ils reposent</h1><p>${tombs.length ? `${tombs.length > 1 ? tombs.length + " tombes connues" : "Une tombe connue"}${photos ? ` et ${many(photos, "photo")}` : ""}.${VILLAGES.length ? " Choisissez un village sur la carte pour voir ses tombes." : ""}` : "Aucune tombe connue pour l'instant."}</p><svg id="gmap" role="group" aria-label="Carte des cimetières"></svg>
      <ul class="gkey small"><li><svg width="22" height="26" aria-hidden="true"><path class="stone" d="${stone(10, 25)}" transform="translate(11 25.5)"/></svg>Tombe connue, avec le nombre de nos proches</li><li${old.length ? "" : " hidden"}><svg width="22" height="20" aria-hidden="true"><path class="stone old" d="${stone(6, 15)}" transform="translate(11 17)"/></svg>Inhumation avant 1800, tombe disparue</li></ul></div>
    <div class="glist">${known.map(c => `<section class="cem" id="${plot(c)}"><h2 tabindex="-1">${esc(c.place)}</h2><p class="muted">${esc([c.name, c.area].filter(Boolean).join(", "))}</p>${c.tombs.map(tomb).join("")}<a class="btn" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(c.map || [c.name, c.place].filter(Boolean).join(", "))}" target="_blank" rel="noopener noreferrer">Comment y aller (Google Maps)</a></section>`).join("")}
    ${old.length ? `<section class="cem"><h2>Avant 1800</h2><p>Les registres disent où ils ont été inhumés. Ces tombes ont disparu presque partout.</p>${old.map(c => `<div class="tomb" id="${plot(c)}"><h3 tabindex="-1">${esc(c.place)}</h3>${c.tombs.map(t => `<ul class="plain">${names(t)}</ul><p>${[t.note && esc(t.note), act(t)].filter(Boolean).join(" ")}</p>`).join("")}</div>`).join("")}</section>` : ""}
    ${F.lost.length ? `<section class="cem"><h2>Tombes à retrouver</h2><p>Si vous savez où ils reposent, ou si vous avez une photo, dites-le ${P[F.root].living && !secret(P[F.root]) ? "à " + esc(calls(F.root)) : "à la personne qui vous a envoyé cet arbre"}.</p>${F.lost.map(t => `<div class="tomb"><ul class="plain">${names(t)}</ul><p>${esc(t.note)}</p></div>`).join("")}</section>` : ""}</div>`;
    $("#gmap").addEventListener("click", e => {                          // a finger near a stone is enough: the closest one answers
      const g = e.target.closest("[data-g]"), b = $("#gmap").getBoundingClientRect(), far = p => Math.hypot(e.clientX - b.left - p.x, e.clientY - b.top - p.y), n = pinsAt.reduce((a, p) => !a || far(p) < far(a) ? p : a, null);
      if (g) go(g.dataset.g); else if (n && far(n) < 30) go(n.place); });
    $("#gmap").addEventListener("keydown", e => { const g = e.target.closest("[data-g]"); if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); go(g.dataset.g); } });
  }
  const go = p => { const h = "#graves/" + encodeURIComponent(p); if (location.hash === h) drawGraves(p); else location.hash = h; };
  const c = graveOf[who]?.place === place ? graveOf[who] : known.concat(old).find(x => x.place === place), box = c && document.getElementById(plot(c)); if (c) grave = place; graveW = innerWidth; graveMap(grave); if (quiet) return;
  const mine = box && [...box.querySelectorAll(".tomb:not(.stele) [data-i]")].find(x => x.dataset.i === who)?.closest(".tomb"), to = mine && mine !== box.querySelector(".tomb") ? mine : box;            // someone's own tomb, when it is not the first one there
  if (to) { to.scrollIntoView({ block: "start", behavior: calm.matches ? "auto" : "smooth" }); (to === box ? box.querySelector("[tabindex]") : to).focus({ preventScroll: true }); atGrave = to; } else { atGrave = ""; graveTop(); }
}
/* a turned phone or a resized window keeps the tomb that was at the top of the screen */
$("#view-graves").addEventListener("scroll", e => { if (innerWidth !== graveW || !/view-graves|glist/.test(e.target.id + e.target.className)) return; const top = e.target.getBoundingClientRect().top + 90, a = [...document.querySelectorAll(".glist .cem, .glist .tomb")]; atGrave = e.target.scrollTop < 40 ? "" : a.filter(x => x.getBoundingClientRect().top <= top).at(-1) || ""; }, { capture: true, passive: true });
function turned() { const at = atGrave, w = graveW; graveMap(grave); graveW = innerWidth; if (at && w !== graveW) { at.scrollIntoView({ block: "start" }); atGrave = at; } }
let pinsAt = [];
const stone = (w, h) => `M${-w} 0V${w - h}A${w} ${w} 0 0 1 ${w} ${w - h}V0Z`;                                  // a headstone standing on the village
function graveMap(place = "") {
  const svg = $("#gmap"), bare = !VILLAGES.length || !F.graves.length; if (svg) { svg.style.display = bare ? "none" : ""; $(".gkey").hidden = bare; } const W = svg?.clientWidth; if (!W || bare) return; const geo = {}; VILLAGES.forEach(([n, , ring]) => { geo[n] ??= ring; });
  const mid = r => { const xs = r.map(p => p[0]), ys = r.map(p => p[1]); return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; }, d = r => "M" + r.map(p => p.join(" ")).join("L") + "Z";
  const sites = new Map(); F.graves.forEach(c => { const k = c.place + !!c.old, o = sites.get(k); if (o) o.tombs = [...o.tombs, ...c.tombs]; else sites.set(k, { ...c }); });          // one stone per town, even with two cemeteries
  const home = c => { const n = official(c.place); return geo[c.place] ? c.place : geo[n] ? n : geo[NOW[n]] ? NOW[n] : ""; }, all = [...sites.values()], near = all.filter(c => !c.at && home(c)).map(c => ({ c, n: home(c), at: mid(geo[home(c)]) })), seen = near.length ? near.map(n => n.at) : VILLAGES.map(v => mid(v[2])), xs = seen.map(p => p[0]), ys = seen.map(p => p[1]);
  let x1 = Math.min(...xs) - 62, x2 = Math.max(...xs) + 78, y1 = Math.min(...ys) - 125, y2 = Math.max(...ys) + 85;
  const wider = Math.max(0, 420 - (x2 - x1), (y2 - y1) / 1.2 - (x2 - x1)) / 2; x1 -= wider; x2 += wider; const taller = Math.max(0, (x2 - x1) * .55 - (y2 - y1)) / 2; y1 -= taller; y2 += taller;      // one or two graves: still show the country around them
  const k = W / (x2 - x1), land = Math.round((y2 - y1) * k), fs = Math.min(W < 320 ? 16 : W < 520 ? 18 : 24, Math.max(16, parseFloat(getComputedStyle(document.documentElement).fontSize))), X = p => [(p[0] - x1) * k, (p[1] - y1) * k];
  const count = c => new Set(c.tombs.filter(t => !t.title).flatMap(t => t.people)).size, used = [], hits = b => used.some(u => b[0] < u[2] && b[2] > u[0] && b[1] < u[3] && b[3] > u[1]);
  /* graves far from the region (they have coordinates, "at"): at the edge of a wide map, in a strip under a narrow one */
  const away = all.filter(c => c.at), strip = W < 520, cols = strip && away.every(c => wide(c.place, fs, NAME) + 50 < W / 2) ? 2 : 1, H = land + (strip ? Math.ceil(away.length / cols) * (fs + 46) : 0);
  const mid0 = S.centre, corner = {}, far = away.map((c, i) => { const dy = c.at[0] - mid0.lat, dx = (c.at[1] - mid0.lon + 540) % 360 - 180, rad = x => x * Math.PI / 180, km = Math.round(637.1 * Math.acos(Math.min(1, Math.sin(rad(c.at[0])) * Math.sin(rad(mid0.lat)) + Math.cos(rad(c.at[0])) * Math.cos(rad(mid0.lat)) * Math.cos(rad(c.at[1] - mid0.lon))))) * 10, col = i % cols, row = Math.floor(i / cols), west = dx < 0, n = corner[`${west}${dy > 0}`] = (corner[`${west}${dy > 0}`] ?? -1) + 1;
    return { c, west, far: `à ${km} km ${ofTown(mid0.name)}`, p: strip ? [20 + col * W / 2, land + row * (fs + 46) + 34] : [west ? 22 : W - 22, dy > 0 ? 50 + n * 62 : land - 32 - n * 62] }; });
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`); svg.style.height = H + "px"; svg.replaceChildren();
  svg.append(el("path", { class: "land", d: VILLAGES.map(v => d(v[2])).join(""), transform: `scale(${k}) translate(${-x1} ${-y1})`, ...(strip && { "clip-path": "url(#gcut)" }) }));
  if (strip) svg.append(el("clipPath", { id: "gcut" }, [el("rect", { x: x1, y: y1, width: x2 - x1, height: y2 - y1 })]), el("path", { class: "edge", d: `M0 ${land}H${W}` }));
  near.filter(n => !n.c.old).forEach(n => svg.append(el("path", { d: d(geo[n.n]), transform: `scale(${k}) translate(${-x1} ${-y1})`, fill: mix(color(n.c.tombs[0].people[0]), .55) })));
  const pins = [...far, ...near.map(n => ({ c: n.c, p: X(n.at) })).sort((a, b) => !!a.c.old - !!b.c.old)].map(n => ({ ...n, w: n.c.old ? 6 : 13, h: n.c.old ? 15 : 33 }));
  pins.forEach(n => { const [x, y] = n.p; n.y = y + (n.c.old ? 6 : 12); n.box = [x - n.w - 2, n.y - n.h - 2, x + n.w + 2, n.y + 2]; used.push(n.box); });
  pinsAt = pins.map(n => ({ place: n.c.place, x: n.p[0], y: n.y - n.h / 2 }));
  const say = (text, x, y, anchor, cls, size) => el("text", { x, y, "text-anchor": anchor, class: cls, "font-size": size }, text);
  pins.forEach(n => {
    const [x] = n.p, y = n.y, tw = wide(n.c.place, fs, NAME) + 4, g2 = el("g", { class: `pin${n.c.old ? " old" : ""}${n.c.place === place ? " sel" : ""}`, tabindex: 0, role: "link", "data-g": n.c.place, "aria-label": `${n.c.place}, ${count(n.c) ? many(count(n.c)) : "monument"}${n.c.old ? ", avant 1800" : ""}` });
    const up = y - n.h - 4 - fs * .25, spots = n.far ? [strip || n.west ? [x + n.w + 7, y - 16, "start"] : [x - n.w - 7, y - 16, "end"]] : [[x, y + fs, "middle"], [x, up, "middle"], [x + n.w + 5, y - n.h / 2 + 5, "start"], [x - n.w - 5, y - n.h / 2 + 5, "end"], [x + n.w, up, "end"], [x - n.w, up, "start"], [x + n.w, y + fs, "end"], [x - n.w, y + fs, "start"]];
    const boxOf = ([a, b, s]) => { const l = s === "middle" ? a - tw / 2 : s === "end" ? a - tw : a; return [l, b - fs * .8, l + tw, b + fs * .25 + (n.far ? 18 : 0)]; };
    const fits = s => { const b = boxOf(s); return !hits(b) && b[0] > 0 && b[2] < W && b[1] > 0 && b[3] < H; }, clear = s => { const b = boxOf(s); return pins.every(p => p === n || b[0] - 3 > p.box[2] || b[2] + 3 < p.box[0] || b[1] - 12 > p.box[3] || b[3] + 12 < p.box[1]); };
    const at = spots.find(s => fits(s) && clear(s)) || (n.c.old ? null : spots.find(fits) || spots[0]);                    // a name must not seem to belong to the stone next to it
    if (at) used.push(boxOf(at));
    g2.append(el("path", { class: `stone${n.c.old ? " old" : ""}`, d: stone(n.w, n.h), transform: `translate(${x} ${y})` })); if (!n.c.old && count(n.c)) g2.append(say(count(n.c), x, y - 10, "middle", "num", 16));
    if (at) g2.append(say(n.c.place, at[0], at[1], at[2], "nom", fs)); if (n.far) g2.append(say(n.far, at[0], at[1] + 17, at[2], "far", 14)); if (n.far && !strip) g2.append(el("path", { class: "off", d: n.west ? `M5 ${y - 21}l-4 5l4 5` : `M${W - 5} ${y - 21}l4 5l-4 5` }));
    svg.append(g2);
  });
  S.towns.filter(n => geo[n] && !F.graves.some(c => c.place === n)).forEach(n => { const [x, y] = X(mid(geo[n])), w = wide(n, 14, UI), b = [x - w / 2 - 2, y - 5, x + w / 2 + 2, y + 20]; if (b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H || hits(b)) return; used.push(b); svg.insertBefore(el("g", { class: "town" }, [el("circle", { cx: x, cy: y, r: 3 }), say(n, x, y + 17, "middle", "", 14)]), svg.querySelector(".pin")); });
}

/* ---------- summary ---------- */
const TRADES = [[/cultivat|laboureur|agriculteur/, "Cultivateurs et laboureurs"], [/tisserand|toilier/, "Tisserands et toiliers"], [/fileuse/, "Fileuses"], [/journali(er|ère)|manouvrier/, "Journaliers"], [/domestique|servante/, "Domestiques"], [/marin|p[êe]cheur/, "Marins et pêcheurs"], [/charbonni/, "Charbonniers"], [/b[ûu]cheron/, "Bûcherons"], [/charpentier|menuisier/, "Charpentiers et menuisiers"], [/berg(er|ère)/, "Bergers"], [/mar[ée]chal(?! des logis)/, "Maréchaux-ferrants"], [/casseur/, "Casseurs de pierres"], [/couturi/, "Couturières"], [/charron/, "Charrons"], [/tonnelier/, "Tonneliers"], [/scieur de long/, "Scieurs de long"], [/meunier/, "Meuniers"], [/boulang/, "Boulangers"], [/ma[çc]on/, "Maçons"], [/cordonnier|sabotier/, "Cordonniers et sabotiers"], [/tailleur/, "Tailleurs"], [/vigneron/, "Vignerons"], [/marchand/, "Marchands"], [/nourrice/, "Nourrices"]];
function drawSummary() {
  const alive = Object.values(P).filter(p => p.living || young(p)).map(p => [p.given.split(" ").filter(x => /^[\p{L}'’-]+$/u.test(x)), [p.surname, ...p.spouseIds.map(i => P[i].surname)].map(s => bare(s || "")).filter(s => /^[\p{L}'’ -]+$/u.test(s))]).filter(x => x[0].length);
  const about = alive.map(([g, s]) => new RegExp(`(?<!\\p{L})(?:${g.join("|")})(?!\\p{L})(?:${s.length ? `\\s(?:${s.join("|")})(?!\\p{L})|` : ""}(?!\\s\\p{Lu}))`, "u"));       // the first name alone, or with a surname of theirs
  const open = F.open.filter(o => !hideLiving || !about.some(r => r.test(o)));                          // questions about living relatives go when they are hidden
  const known = [...direct].filter(i => i !== F.root).map(i => P[i]).filter(p => !p.living && !young(p)), most = new Set(known.map(p => level[p.id])).size, most1 = Math.min(...known.map(p => year(p.birthDate) || 9999)), y0 = most1 < 9999 ? most1 : 0, first = known.filter(p => year(p.birthDate) === y0);
  const twice = Object.values(E).filter(r => r.check === "confirmed" || r.check === "misread").length, told = Object.values(E).filter(r => r.docType === "family").length, tot = Object.keys(E).length - told;
  const t = TRADES.map(([re, n]) => [n, known.filter(p => re.test(p.occupation))]).filter(x => x[1].length).sort((a, b) => b[1].length - a[1].length), rest = known.filter(p => p.occupation && !TRADES.some(([re]) => re.test(p.occupation))), several = t.flatMap(x => x[1]).length > new Set(t.flatMap(x => x[1])).size;
  $("#view-summary").innerHTML = `<header><h1>${esc([S.family ? "La famille " + S.family : "L'arbre de la famille", S.region].filter(Boolean).join(", "))}</h1><p class="lead">${known.length ? `${many(known.length, "ancêtre")}${most > 1 ? ` sur ${many(most, "génération")}` : ""}${S.area ? ", " + esc(S.area) : ""}.` : "Les recherches n'ont pas encore commencé."}${y0 ? ` La naissance la plus ancienne connue à ce jour : ${list3(first.map(p => esc(full(p))))}, ${NEAR[/^\D+(?= )/.exec(first[0].birthDate)?.[0]] || "en"} ${y0}.` : ""}</p></header>
  <div class="stories">${F.stories.map(s => `<article><h2>${esc(s.title)}</h2>${s.text.split("\n").map(t => `<p>${esc(t)}</p>`).join("")}${(s.records || []).length ? `<p>${s.records.map(([id, label]) => /^https:/.test(id) ? `<a href="${esc(id)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>` : `<a href="#records/${encodeURIComponent(id)}">${esc(label)}</a>`).join("<br>")}</p>` : ""}${(s.people || []).length ? `<p class="who small">${s.people.filter(i => P[i]).map(i => btn(i)).join("")}</p>` : ""}</article>`).join("")}</div>
  ${t.length || rest.length ? `<section class="block"><h2>Leurs métiers</h2><p class="muted">Tels que les actes ou la famille les donnent.${several ? " Certaines personnes apparaissent plusieurs fois, car elles ont changé de métier." : ""}</p><dl class="trades">${t.map(([n, l]) => `<dt>${esc(n)}</dt><dd class="who">${l.map(p => btn(p.id)).join("")}</dd>`).join("")}${rest.length ? `<dt>${t.length ? "Autres métiers" : "Métiers"}</dt><dd>${rest.map(p => btn(p.id, `, ${esc(p.occupation)}`)).join("<br>")}</dd>` : ""}</dl></section>` : ""}
  <section class="block"><h2>Fiabilité</h2><p>${tot ? `${many(tot, "document")} ${tot > 1 ? "lus" : "lu"}${twice ? tot === 1 ? " deux fois et séparément" : `, dont ${twice} deux fois et séparément` : ""}` : told ? "" : "Aucun document lu pour l'instant"}${told ? `${tot ? ", et " : ""}${many(told, "écrit")} ${told > 1 ? "confiés" : "confié"} par la famille` : ""}.${tot + told ? " Les lectures ont été faites par une intelligence artificielle : en cas de doute, vérifiez sur l'original, quand le document en donne le lien." : ""} Un lien est dit probable quand tout concorde sans qu'aucun document ne l'affirme. Les informations sur les proches vivants viennent uniquement de la famille, sans aucune recherche.</p></section>
  ${open.length ? `<section class="block"><h2>Ce qu'il reste à trouver</h2><ul>${open.map(o => `<li>${esc(o)}</li>`).join("")}</ul></section>` : ""}`;
}

/* ---------- search ---------- */
const plain = s => (s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const fold = s => plain(s).replace(/[-'’.,]/g, " ");                 // "Jean-Baptiste" also finds "Jean Baptiste"
const asWords = s => { const all = fold(s).split(/\s+/).filter(Boolean), w = all.filter(x => !/^(mme|madame|mlle|mr|m|monsieur|nee?|epouse|veuve|mrs|miss|ms|widow|wife|born)$/.test(x)); return w.length ? w : all; };
const matches = (words, s) => { const t = fold(s), u = t.replace(/ /g, ""); return words.every(w => t.includes(w) || w.length > 3 && u.includes(w)); };       // "oneill" finds O'Neill
const wedded = p => p.sex === "F" ? p.spouseIds.filter(i => P[i] && !secret(P[i])).map(i => P[i].surname).filter(Boolean) : [];          // women are also known by their husband's name
const q = $("#q"), hits = $("#hits"); let sel = -1, found = [];
function search() {
  const words = asWords(q.value); sel = -1; if (!words.length) return shut();
  if (!Object.keys(spots).length) gather();
  const ok = s => matches(words, s), own = p => ok(full(p));
  found = [...Object.values(P).filter(p => !secret(p) && ok(`${full(p)} ${p.birthDate} ${p.occupation} ${wedded(p).join(" ")}`)).sort((a, b) => own(b) - own(a) || direct.has(b.id) - direct.has(a.id)).slice(0, 8).map(p => ({ go: "person/" + encodeURIComponent(p.id), a: full(p), b: [span(p), p.birthPlace].filter(Boolean).join(", ") })),
    ...Object.values(spots).filter(s => ok(s.name)).slice(0, 4).map(s => ({ go: "places/" + encodeURIComponent(s.name), a: s.name, b: `Lieu, ${events(s.items.length)}` })),
    ...Object.values(E).filter(r => !hush(r) && ok(`${recTitle(r)} ${r.transcriptionFr}`)).slice(0, 4).map(r => ({ go: "records/" + encodeURIComponent(r.id), a: recTitle(r), b: `Document, ${date(r.date)}` }))];
  hits.innerHTML = found.length ? found.map((f, i) => `<li role="option" id="hit${i}" aria-selected="false" data-i="${i}"><b>${esc(f.a)}</b><span>${esc(f.b)}</span></li>`).join("") : `<li class="none">Aucun résultat pour « ${esc(q.value)} ». Essayez un nom de famille ou un village.</li>`;
  hits.hidden = false; q.setAttribute("aria-expanded", "true");
}
const shut = () => { hits.hidden = true; q.setAttribute("aria-expanded", "false"); q.removeAttribute("aria-activedescendant"); };
const take = i => { const f = found[i]; if (!f) return; shut(); q.value = ""; if (location.hash === "#" + f.go) route(); else location.hash = f.go; };
q.addEventListener("input", search); q.addEventListener("focus", () => { if (q.value) search(); });
q.addEventListener("keydown", e => { if (hits.hidden || !found.length) { if (e.key === "Escape") shut(); return; } if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + found.length) % found.length; hits.querySelectorAll("li").forEach((l, i) => l.setAttribute("aria-selected", i === sel)); q.setAttribute("aria-activedescendant", "hit" + sel); hits.children[sel].scrollIntoView({ block: "nearest" }); } else if (e.key === "Enter") { e.preventDefault(); take(Math.max(0, sel)); } else if (e.key === "Escape") shut(); });
hits.addEventListener("pointerdown", e => { const i = e.target.closest("[data-i]")?.dataset.i; if (i !== undefined) { e.preventDefault(); take(+i); } });
q.addEventListener("blur", shut);

/* ---------- phones and tablets: one person at a time ---------- */
/* The half-circle needs a wide screen. On a phone the tree shows one person, the parents above, the child below; touching a name moves there. */
const small = matchMedia("(max-width: 720px), (max-height: 480px)"), touch = matchMedia("(pointer: coarse)"), calm = matchMedia("(prefers-reduced-motion: reduce)");
let wantFan = false; const walking = () => small.matches || (touch.matches && !wantFan);
const walk = $("#walk"), bas = $("#bas"), ROOT = F.root;
const level = { [ROOT]: 0 }, down = {}; { const q = [ROOT]; for (const i of q) for (const x of parents(i)) if (!(x in level)) { level[x] = level[i] + 1; down[x] = i; q.push(x); } }       // down[x]: the child of x who leads to the root
const wayDown = i => { const w = [i]; while (down[i]) w.push(i = down[i]); return w; };
const above = i => { const s = new Set(), go = x => parents(x).forEach(y => { if (!s.has(y)) { s.add(y); go(y); } }); go(i); return [...s]; };
const hues = i => { const h = lineOf[i] ? [LINE[lineOf[i]].color] : level[i] !== undefined ? [...new Set(parents(i).flatMap(hues))] : [], c = h.filter(x => x !== "#7c8aa0"); return c.length ? c : ["#7c8aa0"]; };
const deep = i => { const h = hues(i); return h.length > 1 ? "#66768c" : "#" + [1, 3, 5].map((k, n) => Math.round(parseInt(h[0].slice(k, k + 2), 16) * .66 + [29, 43, 69][n] * .34).toString(16).padStart(2, "0")).join(""); };       // branch colour, dark enough for a thin line

const cap = s => s ? s[0].toUpperCase() + s.slice(1) : s, bare = s => s.replace(/\s*\([^)]*\)|\s*\[(?!\?\])[^\]]*\]/g, "").trim();              // "(ou Le Goff)" goes, the mark [?] stays
const sx = (i, m, f, u) => secret(P[i]) ? u : P[i].sex === "F" ? f : P[i].sex === "M" ? m : u;
const calls = (i, n = level[i] <= 2 ? 1 : 2) => secret(P[i]) ? "Proche" : bare(given(P[i])).split(" ").slice(0, n).join(" ");       // first names as the family would say them; all of them are on the full card
const last = i => secret(P[i]) ? "vivant" : sure(P[i].surname) ? bare(P[i].surname) : noName(P[i]), brief = (i, n) => `${calls(i, n)} ${last(i)}`, ofWho = (i, n = brief(i)) => secret(P[i]) ? "d'un proche vivant" : de(n);
const years = i => secret(P[i]) ? "" : span(P[i]) || (P[i].living ? "" : "dates inconnues"), nw = s => s ? `<span class="nw">${esc(s)}</span>` : "";
const many = (n, w = "personne") => `${n} ${w}${n > 1 ? "s" : ""}`;
const softly = i => doubt(...wayDown(i).slice(1).map(x => P[x]));
const toRoot = () => secret(P[ROOT]) ? "" : " " + de(calls(ROOT));
function relation(i, short) {                                       // "Arrière-grand-père de Paul, côté Martin"
  const n = level[i], l = LINE[lineOf[i]];
  if (n === 0) return "L'arbre part d'ici";
  if (n) return cap(n === 1 ? sx(i, "père", "mère", "parent") : n <= 5 ? "arrière-".repeat(n - 2) + sx(i, "grand-père", "grand-mère", "grand-parent") : "ancêtre") + softly(i) + toRoot() + (short ? "" : (l && n > 1 ? `, côté\u00a0${l.name}` : "") + (n > 5 ? `, ${n}\u00a0générations plus tôt` : ""));
  const s = sibs(i).find(x => level[x] !== undefined), m = P[i].spouseIds[0], f = parents(i)[0];
  if (s) return `${cap(sibling(s, i))}${doubt(P[i], P[s])} ${ofWho(s)}`;
  const c = (childrenOf[i] || []).find(x => level[x] !== undefined) || (childrenOf[i] || [])[0];
  return m ? `${sx(i, "Mari", "Femme", "Conjoint")} ${ofWho(m)}` : c ? `${sx(i, "Père", "Mère", "Parent")}${doubt(P[c])} ${ofWho(c)}` : f ? `${sx(i, "Fils", "Fille", "Enfant")}${doubt(P[i])} ${ofWho(f)}` : "Lien exact avec la famille pas encore trouvé";
}

/* cards */
const link = i => i === ROOT ? "#tree" : "#person/" + encodeURIComponent(i);
const band = i => `<i class="bg">${`<i class="bd">${hues(i).map(c => `<s style="--k:${c}"></s>`).join("")}</i>`}</i>`;
const card = (i, o = {}) => `<a class="box ${o.cls || ""}" href="${link(i)}" data-n="${esc(i)}">${band(i)}${o.label ? `<span class="lb">${esc(o.label)}</span>` : ""}${o.hear ? `<span class="sr">${esc(o.hear)}</span>` : ""}<span class="nm">${esc(calls(i))} <b>${esc(last(i))}</b></span>${years(i) ? `<span class="dt">${nw(years(i))}</span>` : ""}${o.end ? `<span class="dt">${esc(o.end)}</span>` : ""}</a>`;
const row = (i, label) => `<a class="box row" href="${link(i)}" data-n="${esc(i)}">${band(i)}<span class="lb">${[label && esc(label), years(i) && nw(label ? years(i) : cap(years(i)))].filter(Boolean).join(", ")}</span><span class="nm">${esc(calls(i))} <b>${esc(last(i))}</b></span></a>`;
const entry = i => { const who = level[i] > 5 ? "" : relation(i, true); return `<a class="box row abc" href="${link(i)}">${band(i)}<span class="nm"><b>${esc(last(i))}</b> ${esc(secret(P[i]) ? "" : bare(given(P[i])))}</span><span class="dt">${[nw(years(i)), esc(secret(P[i]) ? "" : official(P[i].birthPlace))].filter(Boolean).join(", ")}</span>${who ? `<span class="dt">${esc(who)}</span>` : ""}</a>`; };
const blank = t => `<div class="box nul"><i class="bg"></i>${t}</div>`;
const SOFT = p => `Lien ${p.parentStatus === "uncertain" ? "incertain" : "probable"}, pas encore prouvé`, more = i => `<a class="btn" href="#fiche/${encodeURIComponent(i)}">Voir sa fiche</a>`;

/* one person */
const near = s => (s || "").replace(/\s*\(.*\)$/, "").replace(/,.*$/, "");
const at = s => !s ? "" : /^[a-zé]/.test(s) ? s : /^Le /.test(s) ? "au " + s.slice(3) : /^Les /.test(s) ? "aux " + s.slice(4) : "à\u00a0" + s;
function facts(p) {
  if (secret(p)) return `<p>Informations masquées</p>`;
  const alive = /^after/.test(p.deathDate), say = (w, d, pl) => { const t = [when(d), at(near(pl))].filter(Boolean).join(" "); return t && `${cap(g(p, w))} ${t}`; }, job = bare(p.occupation);
  const f = [say("né", p.birthDate, p.birthPlace), alive ? `Encore en vie en ${year(p.deathDate)}` : say("décédé", p.deathDate, p.deathPlace)].filter(Boolean);
  if (!f.length && !p.living) f.push("Dates de vie inconnues"); if (job && job.length <= 34) f.push(cap(job));
  return f.map(x => `<p>${esc(x)}</p>`).join("");
}
const me = i => `<article class="me" data-n="${esc(i)}">${band(i)}${i === ROOT ? "" : `<p class="rel" id="rel">${esc(relation(i))}</p>`}<h1 class="nm" tabindex="-1" ${i === ROOT ? "" : `aria-describedby="rel"`}>${esc(level[i] <= 2 ? calls(i) : bare(given(P[i])))} <b>${esc(last(i))}</b></h1>${facts(P[i])}${more(i)}</article>`;
function firstScreen() {
  const dad = P[ROOT].fatherId, mum = P[ROOT].motherId, side = (x, label) => !x ? "" : `<div><div class="pair">${parents(x).map(y => card(y, { hear: `${sx(y, "Père", "Mère", "Parent")} ${de(calls(x))} : ` })).join("")}</div><div class="link"></div>${card(x, { label })}</div>`;
  return `<h2 class="top">${secret(P[ROOT]) ? S.family ? "La famille " + esc(S.family) : "Notre famille" : "La famille " + esc(de(calls(ROOT)))}</h2><p class="hint">${dad || mum ? "Touchez un nom pour remonter le temps." : "Ses parents ne sont pas encore connus."}</p><section class="tree start"><div class="two${dad && mum ? "" : " one"}">${side(dad, "Son père")}${side(mum, "Sa mère")}</div><div class="link"></div>${me(ROOT)}</section>`;
}
function onePerson(i) {
  const p = P[i], pa = parents(i), kid = down[i], kids = (childrenOf[i] || []).filter(x => x !== kid), an = above(i), w = level[i] === undefined ? [] : wayDown(i);
  const mates = matesOf(i), wives = mates.filter(x => wed2(i, x)), others = mates.filter(x => !wed2(i, x));
  const with2 = x => { const o = mates.length > 1 && parents(x).find(y => y !== i); return o ? ", avec " + brief(o) : ""; };
  const up = pa.length ? [["fatherId", "Son père", "pas encore trouvé"], ["motherId", "Sa mère", "pas encore trouvée"]].map(([k, label, no]) => p[k] ? card(p[k], { label, end: parents(p[k]).length ? "" : "parents inconnus" }) : blank(`<span class="lb">${label}</span><span>${no}</span>`)).join("")
    : blank(level[i] === undefined ? "<span>Ses parents ne figurent pas dans cet arbre.</span>" : "<span>Ses parents ne sont pas encore connus.<br>L'arbre s'arrête ici.</span>");
  let h = `<section class="tree"><div class="up ${pa.length ? "" : "none"}">${up}</div><div class="link">${pa.length && weak(p) ? `<p>${pa.length > 1 ? `Parents ${p.parentStatus === "uncertain" ? "incertains" : "probables"}, pas encore prouvés` : SOFT(p)}</p>` : ""}</div>${me(i)}`;
  if (kid) h += `<div class="link">${weak(P[kid]) ? `<p>${SOFT(P[kid])}</p>` : ""}</div>${row(kid, sx(kid, "Son fils", "Sa fille", "Son enfant") + with2(kid))}`;
  h += `</section>`;
  const part = (t, a, note = "") => a.length ? `<h2>${t}</h2>${note}<div class="rows">${a.join("")}</div>` : "";
  const wed = wedding(p).length === 1 && /^([^,(]+), ([^,(]+)/.exec(wedding(p)[0]);
  h += part(wives.length > 1 ? sx(i, "Ses épouses", "Ses maris", "Ses conjoints") : sx(wives[0] || i, "Son mari", "Sa femme", "Son conjoint"), wives.map(x => row(x, "")), wives.length === 1 && wed && !secret(p) && official(wed[2]) && !/^(lieu|place) /.test(wed[2]) ? `<p class="note">Mariés ${esc(when(wed[1]))} ${esc(at(wed[2].trim()))}</p>` : "");
  others.forEach(x => { h += part(`${sx(x, "Le père", "La mère", "L'autre parent")} de ${ours(i, x) > 1 ? "ses enfants" : "son enfant"}`, [row(x, "")]); });
  h += part(kid ? (kids.length > 1 ? "Ses autres enfants" : sx(kids[0] || i, "Son autre fils", "Son autre fille", "Son autre enfant")) : kids.length > 1 ? "Ses enfants" : sx(kids[0] || i, "Son fils", "Sa fille", "Son enfant"), kids.map(x => row(x, sx(x, "Fils", "Fille", "Enfant") + doubt(P[x]) + with2(x))));
  h += part("Ses frères et sœurs", sibs(i).map(x => row(x, cap(sibling(i, x)) + doubt(p, P[x]))));
  if (an.length > 4) h += `<h2>Remonter plus loin</h2><div class="rows"><a class="btn" href="#ancetres/${encodeURIComponent(i)}">Voir ses ${an.length} ancêtres</a></div>`;
  if (w.length > 2) h += `<h2>${secret(P[ROOT]) ? "Le chemin jusqu'à aujourd'hui" : esc(cap(de(calls(i, 1))) + " à " + calls(ROOT))}</h2><p class="note">Touchez un nom pour y aller tout de suite.</p><ol class="way">${w.map((x, k) => `<li style="--k:${deep(x)}">${k && weak(P[x]) ? `<p class="soft">${SOFT(P[x])}</p>` : ""}${k ? row(x, `${sx(x, "Fils", "Fille", "Enfant")} ${secret(P[w[k - 1]]) ? "d'un proche" : de(calls(w[k - 1], 1))}`) : `<div class="here"><span class="nm">${esc(brief(x))}</span><br><span class="dt">Vous êtes ici</span></div>`}</li>`).join("")}</ol>`;
  return h;
}

/* finding someone far away: by name, by side of the family, by period */
const est = {}; const guess = i => { if (i in est) return est[i]; est[i] = null; const p = P[i], ys = a => a.map(x => year(P[x].birthDate)).filter(Boolean), c = (childrenOf[i] || []).map(guess).filter(Boolean), s = ys(p.spouseIds), u = ys(parents(i));       // a birth year for everyone, guessed from the family when unknown
  return est[i] = (/^before/.test(p.birthDate) ? year(p.birthDate) - 1 : year(p.birthDate)) || (c.length ? Math.min(...c) - 30 : s[0] || (u.length ? u[0] + 30 : null)); }; Object.keys(P).forEach(guess);
const ERAS = [[1850, 9999, "Depuis 1850", "Nés depuis 1850"], [1800, 1849, "De 1800 à 1850", "Nés entre 1800 et 1850"], [1750, 1799, "De 1750 à 1800", "Nés entre 1750 et 1800"], [1700, 1749, "De 1700 à 1750", "Nés entre 1700 et 1750"], [0, 1699, "Avant 1700", "Nés avant 1700"]];
const born = (ids, e) => ids.filter(x => est[x] >= e[0] && est[x] <= e[1]), abc = (a, b) => plain(last(a) + " " + P[a].given).localeCompare(plain(last(b) + " " + P[b].given)), recent = (a, b) => est[b] - est[a];
const everyone = () => Object.keys(P).filter(i => !secret(P[i]));
const ofSide = l => everyone().filter(i => lineOf[i] === l.key || i === down[l.root]), since = ids => { const y = ids.map(i => year(P[i].birthDate)).filter(Boolean); return y.length ? `jusque vers ${Math.min(...y)}` : ""; };
const page = (title, note, body) => `<div class="leaf"><h1 tabindex="-1">${esc(title)}</h1>${note ? `<p class="note">${esc(note)}</p>` : ""}${body}</div>`;
const tile = (href, title, note, i) => `<a class="box ${i ? "" : "plainbox"}" href="${href}">${i ? band(i) : `<i class="bg"></i>`}<span class="nm">${esc(title)}</span><span class="dt">${esc(note)}</span></a>`;
function names(ids) {                                               // a long list gets its alphabet
  ids = [...ids].sort(abc); if (ids.length <= 30) return `<div class="rows">${ids.map(entry).join("")}</div>`;
  const by = {}; ids.forEach(i => { (by[plain(last(i)).replace(/^[^a-z]+/, "")[0]?.toUpperCase() || "?"] ??= []).push(i); });
  return `<p class="note">Touchez la première lettre du nom.</p><div class="letters">${Object.keys(by).map(k => `<button type="button" data-jump="${k}">${k}</button>`).join("")}</div>${Object.entries(by).map(([k, a]) => `<h2 id="abc-${k}" tabindex="-1">${k}</h2><div class="rows">${a.map(entry).join("")}</div>`).join("")}`;
}
let asked = "";
function results() {
  const ws = asWords(asked), has = t => matches(ws, t), own = i => has(full(P[i])); $("#found").textContent = ""; $("#ways").hidden = !!ws.length; if (!ws.length) return "";
  const hit = everyone().filter(i => { const p = P[i]; return has([full(p), p.birthDate, p.deathDate, p.birthPlace, p.deathPlace, ...wedded(p)].join(" ")); }).sort((a, b) => own(b) - own(a) || recent(a, b));
  $("#found").textContent = hit.length ? many(hit.length) : `Personne ne correspond à « ${asked} ». Essayez seulement le nom de famille, ou un village.`;
  return `<div class="rows">${hit.slice(0, 40).map(entry).join("")}</div>${hit.length > 40 ? `<p class="note">Et ${hit.length - 40} ${hit.length > 41 ? "autres" : "autre"}. Ajoutez un prénom pour raccourcir la liste.</p>` : ""}`;
}
const finder = () => page("Chercher quelqu'un", "", `<label class="field" for="wq">Un nom, un prénom ou un village</label><input id="wq" type="search" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="search" value="${esc(asked)}"><p id="found" class="note" role="status"></p><div id="res"></div>
  <div id="ways">${F.lines.some(l => ofSide(l).length) ? `<h2>Par côté de la famille</h2><div class="grid">${F.lines.map(l => [l, ofSide(l)]).filter(x => x[1].length).map(([l, a]) => tile("#ancetres/" + encodeURIComponent(l.root), "Côté " + l.name, [many(a.length), since(a)].filter(Boolean).join(", "), l.root)).join("")}</div>` : ""}
  ${ERAS.some(e => born(everyone(), e).length) ? `<h2>Par époque</h2><div class="grid">${ERAS.map((e, k) => [e, k, born(everyone(), e).length]).filter(x => x[2]).map(([e, k, n]) => tile("#epoque/" + k, e[2], many(n))).join("")}</div>` : ""}</div>`);
/* A side of the family, or one person's ancestors: the closest by name, the others behind their period. */
function ancestors(i, k) {
  const l = F.lines.find(x => x.root === i), ids = l ? ofSide(l) : above(i).filter(x => !secret(P[x])), title = l ? "Côté " + l.name : "Les ancêtres " + ofWho(i), home = "#ancetres/" + encodeURIComponent(i), e = ERAS[k];
  if (e) return page(title, `${e[3]} : ${many(born(ids, e).length)}`, names(born(ids, e)));
  const close = born(ids, ERAS[0]).sort(recent), far = ids.filter(x => !close.includes(x));
  return page(title, [many(ids.length), since(ids)].filter(Boolean).join(", "), (close.length ? `${far.length ? "<h2>Les plus proches</h2>" : ""}<div class="rows">${close.map(entry).join("")}</div>` : "")
    + (far.length > 12 ? `<h2>${close.length ? "Plus loin dans le temps" : "Choisissez une époque"}</h2><div class="grid">${ERAS.map((x, n) => [x, n, born(far, x).length]).filter(x => x[2]).map(([x, n, c]) => tile(`${home}/${n}`, x[2], many(c))).join("")}</div>` : far.length ? `<h2>${close.length ? "Plus loin dans le temps" : "Tous ses ancêtres"}</h2><div class="rows">${far.sort(recent).map(entry).join("")}</div>` : ""));
}
function era(k, key) {
  const e = ERAS[k], ids = born(everyone(), e), side = s => ids.filter(i => s === "autres" ? !lineOf[i] : lineOf[i] === s), l = LINE[key];
  if (l || key === "autres") return page(e[3], `${l ? "Côté " + l.name : "Autres"} : ${many(side(key).length)}`, names(side(key)));
  return page(e[3], `${many(ids.length)}. Choisissez un côté de la famille.`, `<div class="grid">${F.lines.map(x => [x.key, "Côté " + x.name, x.root]).concat([["autres", "Autres"]]).map(([s, t, r]) => [s, t, r, side(s).length]).filter(x => x[3]).map(([s, t, r, c]) => tile(`#epoque/${k}/${s}`, t, many(c), r)).join("")}</div>`);
}

/* the lines between people, and the size of the text */
const LONGEST = Object.values(P).flatMap(p => bare(p.surname).split(" ")).reduce((a, b) => b.length > a.length && b.length <= 17 ? b : a, "Vandenbrouque");       // the longest surname decides whether two cards fit side by side
function rule() {
  if (!walk.offsetWidth || !walk.firstChild) return; const col = walk.firstChild, t = document.createElement("span");
  t.className = "nm probe"; t.textContent = LONGEST; col.append(t); const w = t.offsetWidth; t.remove();
  col.classList.toggle("pile", w > (col.clientWidth - 34) / 2 - 22);                                  // large text or a narrow phone: one card under the other
  const tree = walk.querySelector(".tree"); if (!tree) return; let svg = tree.querySelector(":scope > svg"); if (!svg) tree.prepend(svg = el("svg", { "aria-hidden": "true" }));
  const pile = col.classList.contains("pile"), R = e => { const l = e.offsetLeft, u = e.offsetTop, w = e.offsetWidth, h = e.offsetHeight; return { l, t: u, b: u + h, x: l + w / 2, y: u + h / 2 }; };
  const centre = tree.querySelector(".me"), M = R(centre), out = [], line = (d, i, dash) => out.push(`<path d="${d}" fill="none" stroke="${deep(i)}" stroke-width="3" ${dash ? 'stroke-dasharray="6 4"' : ""}/>`), ups = [...tree.querySelectorAll(".up > a, .two > div > a")], soft = weak(P[centre.dataset.n]);
  const low = Math.max(0, ...ups.map(e => R(e).b)) + 11;
  ups.forEach(e => { const a = R(e), i = e.dataset.n, s = Math.sign(M.x - a.x); line(pile ? `M${a.l} ${a.y}H18Q10 ${a.y} 10 ${a.y + 8}V${M.t + 4}` : Math.abs(M.x - a.x) < 10 ? `M${a.x} ${a.b}V${M.t + 2}` : `M${a.x} ${a.b}V${low - 8}Q${a.x} ${low} ${a.x + s * 8} ${low}H${M.x}V${M.t + 2}`, i, soft); });
  tree.querySelectorAll(".pair").forEach(e => { if (!e.firstChild) return; const a = R(e), b = R(e.parentNode.querySelector(":scope > a")); line(`M${a.x} ${a.b}V${b.t}`, ROOT); });
  const kid = tree.querySelector(":scope > a"); if (kid) line(`M${M.x} ${M.b}V${R(kid).t}`, centre.dataset.n, weak(P[kid.dataset.n]));
  svg.innerHTML = out.join("");
}
new ResizeObserver(rule).observe(walk);

/* moving about */
let here = ROOT, hand = null, wait = 0, ahead = false; const trail = [], seenAt = {};
const setBar = h => { bas.hidden = !h; bas.innerHTML = h ? `<div>${h}</div>` : ""; };
const backBtn = `<button type="button" class="btn" data-go="back">Retour</button>`, homeBtn = () => `<a class="btn dark" href="#tree">${secret(P[ROOT]) ? "Revenir au début" : `Revenir à ${esc(calls(ROOT))}`}</a>`;
function walkTo(t, a, b) {
  const hash = location.hash || "#tree", first = !trail.length; if (trail.at(-2) === hash) trail.pop(); else if (trail.at(-1) !== hash) trail.push(hash);
  const box = t === "fiche" && P[a] ? "fiche" : t === "chercher" || t === "ancetres" && P[a] || t === "epoque" && ERAS[a] ? "list" : "tree", from = hand; hand = null;
  if (box !== "fiche") closePanel(true);
  if (box === "fiche") { here = a; if (!walk.firstChild) fill(a === ROOT ? firstScreen() : onePerson(a)); openPerson(a, true); setBar(`<button type="button" class="btn dark" data-go="shut">Fermer la fiche</button>`); ahead = false; if (!first) panel.querySelector("h1").focus({ preventScroll: true }); return; }
  if (box === "list") { fill(t === "chercher" ? finder() : t === "ancetres" ? ancestors(a, b) : era(a, b)); if (t === "chercher") $("#res").innerHTML = results(); setBar(backBtn + `<a class="btn dark" href="${link(here)}">Revenir à l'arbre</a>`); }
  else { here = t === "person" && P[a] ? a : ROOT; fill(here === ROOT ? firstScreen() : onePerson(here)); setBar(here === ROOT ? `<a class="btn" href="#chercher">Chercher quelqu'un</a>` : backBtn + homeBtn() + `<a class="btn" href="#chercher">Chercher</a>`); }
  walk.scrollTop = ahead ? 0 : seenAt[hash] || 0; ahead = false;
  if (from && from.i === here && box === "tree" && !calm.matches) glide(from);
  if (!first) walk.querySelector("h1")?.focus({ preventScroll: true });
}
const fill = h => { walk.innerHTML = `<div class="col">${h}</div>`; rule(); };
/* Only the touched card moves: it goes to the middle, and its own family appears around it. */
function glide(from) {
  const e = walk.querySelector(".me"), bg = e.querySelector(".bg"), n = e.querySelector(".nm"), b = bg.getBoundingClientRect(), m = n.getBoundingClientRect(), move = { duration: 420, easing: "cubic-bezier(.3,.1,.2,1)" }, k = from.size / parseFloat(getComputedStyle(n).fontSize);
  bg.animate([{ transformOrigin: "0 0", transform: `translate(${from.box.left - b.left}px,${from.box.top - b.top}px) scale(${from.box.width / b.width},${from.box.height / b.height})` }, { transformOrigin: "0 0", transform: "none" }], move);
  n.animate([{ transformOrigin: "0 0", transform: `translate(${from.name.left - m.left}px,${from.name.top - m.top}px) scale(${k})` }, { transformOrigin: "0 0", transform: "none" }], move);
  [...e.children, ...walk.querySelectorAll(".tree > :not(.me), .col > :not(.tree)")].forEach(x => { if (x !== bg && x !== n) x.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, delay: 240, fill: "backwards" }); });
}
let tap = { x: 0, y: 0 };
document.addEventListener("click", e => {                             // shaky thumbs: a second tap on the same spot must not climb two steps
  if (!walking() || !e.target.closest("#walk, #bas")) return; const now = performance.now(), near2 = Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 40;
  if (e.detail && now < wait + (near2 ? 800 : 400)) { e.preventDefault(); e.stopPropagation(); return; }
  const a = e.target.closest("a, button"); if (!a) return; if (a.matches("[data-jump]")) { const h = document.getElementById("abc-" + a.dataset.jump); h.scrollIntoView({ block: "start" }); h.focus({ preventScroll: true }); return; }
  wait = now; tap = { x: e.clientX, y: e.clientY };
  if (a.dataset.go === "back") { if (trail.length > 1) history.back(); else location.hash = link(down[here] || ROOT); return; }
  if (a.dataset.go === "shut") return shutCard();
  if (a.getAttribute("href") === location.hash) { e.preventDefault(); walk.scrollTo(0, 0); graveTop(); return; }
  ahead = true; const n = a.dataset.n && a.querySelector(".nm"); if (n) hand = { i: a.dataset.n, box: a.getBoundingClientRect(), name: n.getBoundingClientRect(), size: parseFloat(getComputedStyle(n).fontSize) };
}, true);
const shutCard = () => { if (trail.at(-2) === link(here)) history.back(); else location.replace(link(here)); };
walk.addEventListener("scroll", () => { seenAt[location.hash || "#tree"] = walk.scrollTop; }, { passive: true });
walk.addEventListener("input", e => { if (e.target.id === "wq") { asked = e.target.value.trim(); $("#res").innerHTML = results(); } });

/* ---------- moving between views ---------- */
let tab = "tree"; const TABS = ["tree", "records", "timeline", "places", "graves", "summary"], DRAW = { records: drawRecords, timeline: drawTimeline, places: drawPlaces, graves: drawGraves, summary: drawSummary };
function show(t) { tab = t; hideTip(); TABS.forEach(n => { $("#view-" + n).hidden = n !== t; }); document.querySelectorAll("#tabs a").forEach(a => a.getAttribute("href") === "#" + t ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")); }
const menu = $("#menu"), setMenu = on => { $("#tabs").classList.toggle("open", on); menu.setAttribute("aria-expanded", on); menu.textContent = on ? "Fermer" : "Menu"; };
function route() {
  const safe = x => { try { return decodeURIComponent(x); } catch { return ""; } }, raw = location.hash.slice(1).split("/"), on = walking();
  let t = raw[0], arg = safe(raw.slice(1).join("/")); const again = stepped(); setMenu(false); document.body.classList.toggle("walk", on); $("#simple").hidden = !touch.matches || on; $("#wide").hidden = !on || small.matches;
  if (on && (t === "person" || t === "fiche" || !TABS.includes(t) || t === "tree")) { show("tree"); return walkTo(t, safe(raw[1] || ""), safe(raw[2] || "")); }
  setBar(on && small.matches ? `${t === "graves" && F.graves.length && VILLAGES.length ? `<a class="btn" href="#graves">Voir la carte</a>` : ""}<a class="btn${t === "graves" && F.graves.length && VILLAGES.length ? " dark" : ""}" href="${link(here)}">Revenir à l'arbre</a>` : "");
  if (t === "fiche" || t === "ancetres") { t = "person"; arg = safe(raw[1] || ""); }                    // links kept from a phone
  if (t === "person" && P[arg]) { if (tab !== "tree" || $("#view-tree").hidden) show("tree"); if (!pathTo(arg, base)) { if (base !== F.root) rebase(F.root); } const w = pathTo(arg, base); if (w && w.length - 1 > gens) { $("#gens").value = gens = w.length - 1; drawFan(); fitFan(); } openPerson(arg); return; }
  if (!TABS.includes(t)) t = "tree"; const same = tab === t && !$("#view-" + t).hidden && (t !== "places" || mapLayer); show(t); closePanel(true);
  if (t === "tree") fitFan(); else if (t === "places") { picked = arg; if (same) side(); else drawPlaces(); } else if (t === "graves") drawGraves(safe(raw[1] || ""), safe(raw[2] || ""), again); else DRAW[t](arg);
  if (again) putBack();
}
/* Each step in the history keeps how far its page was scrolled, so that going back finds the same line again. */
const kept = {}; let step = ""; const slot = e => e.id || e.classList?.[0];
document.addEventListener("scroll", e => { if (e.target.closest?.(".view") && e.target !== walk && slot(e.target)) (kept[step] ??= {})[slot(e.target)] = e.target.scrollTop; }, { capture: true, passive: true });
const stepped = () => { const s = history.state?.step; if (s in kept) { step = s; return true; } step = s || "s" + Math.random(); kept[step] = {}; try { if (!s) history.replaceState({ step }, ""); } catch {} return false; };
const putBack = () => { for (const [k, y] of Object.entries(kept[step])) { const e = document.getElementById(k) || $("." + k); if (e) e.scrollTop = y; } };
addEventListener("hashchange", route);
const relay = () => { route(); fitFan(); }; small.addEventListener("change", relay); touch.addEventListener("change", relay);
$("#simple").onclick = () => { wantFan = false; relay(); }; $("#wide").onclick = () => { wantFan = true; relay(); };
menu.onclick = () => setMenu(menu.getAttribute("aria-expanded") !== "true"); $("#tabs").addEventListener("click", e => { if (e.target.closest("a")) setMenu(false); });
document.addEventListener("click", e => {
  const p = e.target.closest("[data-p]"); if (p) { const h = "person/" + encodeURIComponent(p.dataset.p); if (location.hash === "#" + h) openPerson(p.dataset.p); else location.hash = h; return; }
  if (e.target.id === "close") { closePanel(); history.replaceState(null, "", "#tree"); }
  if (e.target.id === "recentre") { const id = chosen; rebase(id); openPerson(id, true); }
});
const pick = id => { const h = "#person/" + encodeURIComponent(id); if (location.hash === h) openPerson(id); else location.hash = h; };
fan.addEventListener("click", e => { const c = e.target.closest(".cell"); if (c) pick(c.dataset.id); });
fan.addEventListener("keydown", e => { const c = e.target.closest(".cell"); if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); pick(c.dataset.id); } });
fan.addEventListener("pointermove", e => { const c = e.target.closest(".cell"); if (!c || fan.classList.contains("drag")) return hideTip(); const p = P[c.dataset.id]; showTip(e, `<b>${esc(full(p))}</b>${esc([span(p), secret(p) ? "" : p.birthPlace].filter(Boolean).join(", "))}`); });
fan.addEventListener("pointerleave", hideTip);
const zoomFan = panZoom(fan, applyFan, fv, .12, 6);
$("#zin").onclick = () => zoomFan(1.35); $("#zout").onclick = () => zoomFan(1 / 1.35); $("#zfit").onclick = fitFan;
$("#home").onclick = () => rebase(F.root);
$("#gens").onchange = e => { gens = +e.target.value; drawFan(); fitFan(); };
/* Everything already drawn is drawn again, so that nothing about a living person stays behind. */
function setHide(on) {
  hideLiving = on; document.querySelectorAll(".hide").forEach(x => { x.checked = on; }); for (const k in spots) delete spots[k]; asked = ""; q.value = ""; shut(); hideTip(); mapLayer = null; picked = ""; nameHome();
  ["#view-graves", "#view-records", "#view-timeline", "#view-places", "#view-summary", "#walk"].forEach(s => $(s).replaceChildren()); if (panel.hidden) panel.replaceChildren(); drawFan(); applyFan(); if (walking() || tab !== "tree") route(); else if (chosen) openPerson(chosen, true);
}
document.querySelectorAll(".hide").forEach(h => { h.onchange = e => setHide(e.target.checked); });
addEventListener("pageshow", () => { const on = [...document.querySelectorAll(".hide")].some(x => x.checked); if (on !== hideLiving) setHide(on); });          // a browser may bring the page back with the box still ticked
addEventListener("keydown", e => { if (/INPUT|SELECT/.test(e.target.tagName) || e.metaKey || e.ctrlKey) return; if (e.key === "Escape" && walking()) { if (menu.getAttribute("aria-expanded") === "true") { setMenu(false); menu.focus(); } else if (!panel.hidden) shutCard(); return; } if (e.key === "Escape" && !panel.hidden) { closePanel(); history.replaceState(null, "", "#tree"); } if (tab === "tree") { if (e.key === "+" || e.key === "=") zoomFan(1.35); if (e.key === "-") zoomFan(1 / 1.35); if (e.key === "0") fitFan(); } });
let rs; addEventListener("resize", () => { clearTimeout(rs); rs = setTimeout(() => { if (tab === "tree") fitFan(); if (tab === "timeline") drawTimeline(); if (tab === "places") drawPlaces(); if (tab === "graves") turned(); }, 150); });
$("#lines").innerHTML = F.lines.map(l => `<button type="button" aria-pressed="false" data-l="${l.key}" style="--c:${l.color}">${esc(l.name)}</button>`).join("");
$("#lines").onclick = e => { const l = e.target.closest("[data-l]")?.dataset.l; if (!l) return; if (walking()) { location.hash = link(LINE[l].root).slice(1); return; } focusLine = focusLine === l ? "" : l; document.querySelectorAll("#lines button").forEach(b => b.setAttribute("aria-pressed", b.dataset.l === focusLine)); if (tab !== "tree") location.hash = "tree"; mark(); };
document.title = S.title; $(".home").textContent = S.family ? "Famille " + S.family : "Arbre de famille"; setGens(); $("#gens").value = gens = Math.min(gens, 4); drawFan(); route();      // five generations are readable at a glance; the rest is one click away
})();
