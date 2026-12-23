// tools/browser.sh shot <page.html[#hash]> <out.png> [w=375] [h=629] [zoom=1.0625 (an iPhone really shows 17 px text)] [touch=0 (a computer)] [step ...]
// steps, run in order: click=<css or text=...>  wait=<ms>  scroll=<px>  back  shot=<extra.png>  eval=<js expression, result printed>
// Phone emulation: touch, 2x pixels, no network. Prints page errors and sideways overflow.
const pw = require(process.env.PWC); const path = require("path");
const [, , page, out, ...rest] = process.argv; const o = { w: 375, h: 629, zoom: 1, touch: 1 }, steps = [];
for (const a of rest) { const i = a.indexOf("="), k = i < 0 ? a : a.slice(0, i), v = a.slice(i + 1); if (k in o) o[k] = +v; else steps.push([k, v]); }
(async () => {
  const b = await pw.chromium.launch({ executablePath: process.env.SHELL_BIN });
  const c = await b.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: 2, hasTouch: o.touch !== 0, isMobile: o.w < 700, locale: "fr-FR" });
  await c.route(/^https?:/, r => /^http:\/\/localhost:4174\//.test(r.request().url()) ? r.continue() : r.abort());
  const p = await c.newPage(); p.on("pageerror", e => console.log("PAGE ERROR", e.message)); p.on("console", m => m.type() === "error" && console.log("CONSOLE", m.text()));
  const [f, h] = page.split("#"); await p.goto((/^http/.test(f) ? f : "file://" + path.resolve(f)) + (h ? "#" + h : "")); await p.waitForTimeout(400);
  if (o.zoom !== 1) await p.addStyleTag({ content: `html{font-size:${o.zoom * 100}% !important}` });
  for (const [k, v] of steps) { try { if (k === "click") await p.locator(v).first().click({ timeout: 3000 }); else if (k === "wait") await p.waitForTimeout(+v); else if (k === "scroll") await p.mouse.wheel(0, +v); else if (k === "back") await p.goBack(); else if (k === "shot") await p.screenshot({ path: v }); else if (k === "eval") console.log("eval", JSON.stringify(await p.evaluate(v))); } catch (e) { console.log("STEP FAILED", k, v, e.message.split("\n")[0]); } await p.waitForTimeout(450); }
  await p.screenshot({ path: out }); console.log("overflow", await p.evaluate("document.documentElement.scrollWidth-innerWidth"), "url", (await p.url()).split("#")[1] || ""); await b.close();
})();
