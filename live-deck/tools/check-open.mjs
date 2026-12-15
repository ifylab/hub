// SPDX-License-Identifier: Apache-2.0
// Opens the deck the way a person does (plain Edge, file://, no test flags) and
// checks the theme's fonts, the keys and the presenter window, then opens it as a
// computer that asks for reduced motion would (Windows with animation effects off).
// Exits 1 when a font does not load from the deck's own files, the motion check
// fails or a page logs an error.
// Usage (from deck/): node tools/check-open.mjs
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";
const url = pathToFileURL(join(dirname(fileURLToPath(import.meta.url)), "..", "index.html")).href;
const browser = await launch({ defaultViewport: { width: 1920, height: 1080 } });
const page = await browser.newPage();
const errors = [];
page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto(url);
await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
// Every family the theme names (--deck-font, --deck-font-display, --deck-font-label)
// must load from the deck's own files: a family with no @font-face, or a file that
// fails, would show the room a fallback font.
const fonts = await page.evaluate(async () => {
  const css = getComputedStyle(document.documentElement);
  const names = new Set();
  for (const prop of ["--deck-font", "--deck-font-display", "--deck-font-label"]) {
    const first = css.getPropertyValue(prop).split(",")[0].trim();
    if (first && !/^(system-ui|ui-|sans-serif|serif|monospace)/.test(first)) names.add(first);
  }
  const out = [];
  for (const family of names) {
    try {
      const faces = await document.fonts.load(`400 64px ${family}`);
      out.push({ family, faces: faces.length, ok: faces.length > 0 && faces.every((x) => x.status === "loaded") });
    } catch (err) {
      out.push({ family, faces: 0, ok: false, error: String(err) });
    }
  }
  return out;
});
const fontsOk = fonts.length > 0 && fonts.every((f) => f.ok);
await page.keyboard.press("Space"); await new Promise((r) => setTimeout(r, 1200));
const afterSpace = await page.evaluate(() => window.stage.state);
const popupP = new Promise((res) => browser.once("targetcreated", (t) => res(t.page())));
await page.keyboard.press("s");
const pv = await popupP; await new Promise((r) => setTimeout(r, 1500));
const pvText = await pv.evaluate(() => ({ pos: document.getElementById("pv-pos")?.textContent, cur: document.getElementById("pv-cur")?.src.split("/").pop(), next: document.getElementById("pv-next")?.src.split("/").pop(), notes: document.getElementById("pv-notes")?.textContent.trim().slice(0, 60) }));
await pv.keyboard.press("ArrowRight"); await new Promise((r) => setTimeout(r, 1200));
const afterPresenterKey = await page.evaluate(() => window.stage.state);
// Reduced motion: three presses (two of them change slides) must cut, with no view
// transition, and the presenter window must warn; with ?motion they morph again.
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function reducedRun(query) {
  const p = await browser.newPage();
  p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  p.on("pageerror", (e) => errors.push("pageerror: " + e.message));
  await p.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
  await p.evaluateOnNewDocument(() => {
    window.__morphs = 0;
    const start = document.startViewTransition?.bind(document);
    if (start) document.startViewTransition = (arg) => (window.__morphs++, start(arg));
  });
  await p.goto(url + query);
  await p.waitForFunction(() => document.documentElement.classList.contains("ready"));
  for (let n = 0; n < 3; n++) {
    await p.keyboard.press("Space");
    await sleep(1000);
  }
  const morphs = await p.evaluate(() => window.__morphs);
  const popup = new Promise((res) => browser.once("targetcreated", (t) => res(t.page())));
  await p.keyboard.press("s");
  const w = await popup;
  await sleep(1500);
  const warns = await w.evaluate(() => !document.getElementById("pv-warn").hidden);
  await w.close();
  await p.close();
  return { morphs, warns };
}
const reduced = await reducedRun("");
const reducedWithMotion = await reducedRun("?motion");
const motionOk = reduced.morphs === 0 && reduced.warns && reducedWithMotion.morphs > 0 && !reducedWithMotion.warns;
console.log(
  JSON.stringify({ fontsOk, fonts, afterSpace, presenter: pvText, afterPresenterKey, motionOk, reduced, reducedWithMotion, errors }, null, 1),
);
await browser.close();
process.exit(fontsOk && motionOk && !errors.length ? 0 : 1);
