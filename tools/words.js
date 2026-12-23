// tools/browser.sh words "<the one-file tree>.html"   Prints every text the app shows, once each, without the ones that come from the research files.
// For proofreading, and to find what is left in the old language after a translation. Phone and computer, with living people shown and hidden.
const pw = require(process.env.PWC);
(async () => {
  const b = await pw.chromium.launch({ executablePath: process.env.SHELL_BIN }), F = "file://" + require("path").resolve(process.argv[2]), all = new Set();
  await Promise.all([[375, 629, true, false], [375, 629, true, true], [1280, 800, false, false], [1280, 800, false, true]].map(async ([w, h, touch, hide]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, reducedMotion: "reduce" }), p = await c.newPage(); await p.goto(F); await p.waitForTimeout(300);
    (await p.evaluate(async hide => {
      const D = window.FAMILY, out = new Set(), data = new Set(), tick = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      (function walk(x) { if (typeof x === "string") data.add(x.trim()); else if (x && typeof x === "object") Object.values(x).forEach(walk); })({ ...D, settings: { ...D.settings, events: [], title: "" } });
      const look = () => { const t = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n; const add = s => { s = (s || "").replace(/\s+/g, " ").trim(); if (/\p{L}{2}/u.test(s) && !data.has(s)) out.add(s); };
        while (n = t.nextNode()) if (!/SCRIPT|STYLE/.test(n.parentElement.tagName)) add(n.data); document.querySelectorAll("[aria-label],[placeholder],[alt],[title]").forEach(e => ["aria-label", "placeholder", "alt", "title"].forEach(a => add(e.getAttribute(a)))); };
      out.add(document.title); if (hide) { const x = document.querySelector("#hide"); x.checked = true; x.onchange({ target: x }); }
      const ids = Object.keys(D.people), pages = ["tree", "records", "timeline", "places", "graves", "summary", "chercher", ...[0, 1, 2, 3, 4].map(k => "epoque/" + k), ...D.lines.map(l => "ancetres/" + l.root), ...ids.flatMap(i => ["person/" + i, "fiche/" + i, "ancetres/" + i])];
      for (const g of pages) { location.hash = "#" + g; await tick(); look(); }
      for (const [box, word] of [["#q", "zzz"], ["#wq", "zzz"], ["#rq", "zzz"]]) { location.hash = box === "#wq" ? "#chercher" : "#records"; await tick(); const e = document.querySelector(box); if (!e) continue; e.value = word; e.dispatchEvent(new Event("input", { bubbles: true })); await tick(); look(); }
      return [...out];
    }, hide)).forEach(t => all.add(t)); await c.close();
  }));
  await b.close(); console.log([...all].sort((a, b) => a.localeCompare(b)).join("\n"));
})();
