// tools/browser.sh all "<the one-file tree>.html"   Opens every person and every tab at six phone sizes and text sizes.
// Reports sideways overflow, cut text, missing people, buttons under 44 px, script errors and any request to the web.
const pw = require(process.env.PWC);
(async () => {
  const b = await pw.chromium.launch({ executablePath: process.env.SHELL_BIN }), F = "file://" + require("path").resolve(process.argv[2]);
  const sizes = [[375, 629, 1], [320, 568, 1], [430, 800, 1], [812, 375, 1], [375, 629, 1.6], [320, 568, 2]];
  await Promise.all(sizes.map(async ([w, h, z]) => {
    const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: w < 700, reducedMotion: "reduce" }), errs = [], ext = [];
    const p = await c.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("request", r => /^https?:/.test(r.url()) && ext.push(r.url()));
    await p.goto(F); if (z !== 1) await p.addStyleTag({ content: `html{font-size:${z * 100}% !important}` }); await p.waitForTimeout(300);
    const r = await p.evaluate(async W => {
      const bad = { over: [], cut: [], noMe: [], small: new Set(), brokenLinks: new Set() }, tick = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))), ids = Object.keys(window.FAMILY.people);
      const check = tag => { if (document.documentElement.scrollWidth > W) bad.over.push(tag);
        document.querySelectorAll("main .walk *, main .view:not([hidden]) *, .bas *, header *").forEach(e => { if (!e.getClientRects().length || e.closest("svg,select,.strip")) return; if (e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== "visible" && getComputedStyle(e).overflowX !== "auto" && !e.matches(".sr,.vh")) bad.cut.push(tag + " " + e.tagName + "." + e.className); const r = e.getBoundingClientRect(); if (r.right > W + 2 && r.width && !e.closest(".sr,.vh")) bad.over.push(tag + " " + e.tagName + "." + e.className); if (e.matches("a.box,button,a.btn,.bas a") && r.height && r.height < 43.5) bad.small.add(e.tagName + "." + e.className + " " + Math.round(r.height)); }); };
      for (const i of ids) { location.hash = "#person/" + i; await tick(); check(i); const m = document.querySelector("#walk .me"); if (!m || !m.getClientRects().length) bad.noMe.push(i); }
      for (const i of ids.slice(0, 60)) { location.hash = "#fiche/" + i; await tick(); check("fiche " + i); }
      for (const h of ["records", "timeline", "places", "graves", "summary", "chercher", ...window.FAMILY.graves.map(g => "graves/" + encodeURIComponent(g.place))]) { location.hash = "#" + h; await tick(); await tick(); check(h); }
      return { n: ids.length, over: [bad.over.length, bad.over.slice(0, 5)], cut: [bad.cut.length, bad.cut.slice(0, 5)], noMe: [bad.noMe.length, bad.noMe.slice(0, 5)], small: [...bad.small].slice(0, 8) };
    }, w);
    console.log(w, h, z, JSON.stringify(r), "errors", errs.slice(0, 3), "external", ext.length);
  }));
  await b.close();
})();
