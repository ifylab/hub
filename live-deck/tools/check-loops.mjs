// SPDX-License-Identifier: Apache-2.0
// Plays each looping slide (data-loop) as a presenter would: arrive with Space,
// film one cycle and a bit (JPEG frames every ~500 ms), then check that Space
// leaves the slide, Left comes back to the loop's first step, and Left inside
// the loop goes to the step before it. Also opens the presenter window on one
// loop and reads its notes and next preview. Writes out/loops/.
// Usage (from deck/): node tools/check-loops.mjs
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(join(here, "..", "index.html")).href;
const out = join(here, "..", "out", "loops");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const browser = await launch({
  args: ["--hide-scrollbars", "--force-color-profile=srgb", "--allow-file-access-from-files"],
  defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const page = await browser.newPage();
const errors = [];
page.on("console", (m) => (m.type() === "error" || m.type() === "warning") && errors.push(m.text()));
page.on("pageerror", (e) => errors.push("pageerror: " + e.message));
await page.goto(url, { waitUntil: "load" });
await page.waitForFunction(() => document.documentElement.classList.contains("ready") && window.stage);
await page.evaluate(() => document.fonts.ready);
const list = await page.evaluate(() => window.stage.list());
const state = () => page.evaluate(() => window.stage.state);
const report = { loops: [], errors };

for (const s of list.filter((x) => x.loop)) {
  const rows = s.loop.split(/\s+/).map((r) => r.split(":").map(Number));
  const first = rows[0][0];
  const cycle = rows.reduce((a, r) => a + r[1], 0);
  // The state a presenter comes from: the step before the loop, or the previous slide's last step.
  const from = first > 0 ? { i: s.index, k: first - 1 } : { i: s.index - 1, k: list[s.index - 1].steps - 1 };
  await page.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), from.i, from.k);
  await sleep(900);
  await page.keyboard.press("Space");
  const t0 = Date.now();
  const dir = join(out, s.id);
  mkdirSync(dir);
  const frames = [];
  while (Date.now() - t0 < cycle + 2500) {
    const ms = Date.now() - t0;
    const st = await state();
    const buf = await page.screenshot({ type: "jpeg", quality: 60 });
    const name = `${String(frames.length).padStart(2, "0")}-${String(ms).padStart(5, "0")}ms-step${st.step}.jpg`;
    writeFileSync(join(dir, name), buf);
    frames.push({ ms, id: st.id, step: st.step });
    await sleep(Math.max(0, 500 - (Date.now() - t0 - ms)));
  }
  const inLoop = await state();
  await page.keyboard.press("Space");
  await sleep(1400);
  const afterNext = await state();
  await page.keyboard.press("ArrowLeft");
  await sleep(1400);
  const afterBack = await state();
  let afterPrevInLoop = null;
  if (first > 0) {
    await page.keyboard.press("ArrowLeft");
    await sleep(1200);
    afterPrevInLoop = await state();
  }
  // Count from arrival: the first sample can come before the transition has run.
  const here = frames.slice(Math.max(0, frames.findIndex((f) => f.id === s.id)));
  report.loops.push({
    id: s.id,
    loop: s.loop,
    cycleMs: cycle,
    stepsSeen: here.map((f) => f.step).join(""),
    leftSlide: here.some((f) => f.id !== s.id),
    inLoop,
    afterNext,
    afterBack,
    afterPrevInLoop,
  });
}

// The presenter window, opened on the first loop: it should stay on the loop's
// first step with every loop note lit, and its Next key should leave the loop.
const pw = list.find((x) => x.loop);
if (pw) {
  const firstStep = Number(pw.loop.trim().split(/\s+/)[0].split(":")[0]);
  await page.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), pw.index, firstStep);
  await sleep(500);
  const popupP = new Promise((res) => browser.once("targetcreated", (t) => res(t.page())));
  await page.keyboard.press("s");
  const pv = await popupP;
  await sleep(4000); // past the first tick: the presenter view must not follow each loop step
  report.presenter = await pv.evaluate(() => ({
    pos: document.getElementById("pv-pos")?.textContent,
    cur: document.getElementById("pv-cur")?.src.split("#").pop(),
    next: document.getElementById("pv-next")?.src.split("#").pop(),
    nowLines: document.querySelectorAll("#pv-notes p.now").length,
    allLines: document.querySelectorAll("#pv-notes p").length,
  }));
  report.deckAfterPresenter = await state();
  await pv.keyboard.press("ArrowRight");
  await sleep(1400);
  report.afterPresenterNext = await state();
}
writeFileSync(join(out, "report.json"), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
await browser.close();
