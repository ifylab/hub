// SPDX-License-Identifier: Apache-2.0
// Plays each clip the way the talk reaches it (headless Edge or Chrome, file://): from the
// state before the clip first shows, one press of Space, then checks that the clip decodes
// and runs (when it carries data-autoplay), and that it stops once the deck moves on.
// A clip is a <video> on a slide. Clips are usually kept outside git: a missing one shows
// its poster tagged "Clip to come" (deck.js marks that slot with data-clip), and this
// check fails it. Prints one line per clip; exits 1 if any clip is missing or fails.
// Usage (from deck/): node tools/check-clips.mjs
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";

const deckDir = join(dirname(fileURLToPath(import.meta.url)), "..");
const url = pathToFileURL(join(deckDir, "index.html")).href;
const browser = await launch({ defaultViewport: { width: 1920, height: 1080 } });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ready = (page) => page.waitForFunction(() => document.documentElement.classList.contains("ready") && window.stage);

// Every clip: its slide, the first step at which it shows, and whether it is missing.
const scan = await browser.newPage();
await scan.goto(url + "?noloop");
await ready(scan);
const list = await scan.evaluate(() => window.stage.list());
const clips = [];
for (const s of list) {
  for (let k = 0; k < s.steps; k++) {
    await scan.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), s.index, k);
    const found = await scan.evaluate((id) => {
      const slide = document.getElementById(id);
      const shown = (el) => !el.closest("[data-off]");
      return [
        ...[...slide.querySelectorAll("video")].filter(shown).map((v) => ({ src: v.getAttribute("src"), missing: false })),
        ...[...slide.querySelectorAll("[data-clip]")].filter(shown).map((el) => ({ src: el.dataset.clip, missing: true })),
      ];
    }, s.id);
    for (const c of found) {
      if (!clips.some((x) => x.src === c.src && x.id === s.id)) clips.push({ ...c, index: s.index, id: s.id, step: k });
    }
  }
}
await scan.close();
if (!clips.length) console.log("No clips in this deck.");

let failed = 0;
for (const c of clips) {
  if (c.missing) {
    failed++;
    console.log(`FAIL ${c.id}: ${c.src} is missing; clips are kept outside git, so restore it first (the talk's README.md)`);
    continue;
  }
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(url);
  await ready(page);
  // The state a presenter comes from: the step before, or the previous slide's last step.
  const from = c.step > 0 ? { i: c.index, k: c.step - 1 } : c.index > 0 ? { i: c.index - 1, k: list[c.index - 1].steps - 1 } : null;
  if (from) {
    await page.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), from.i, from.k);
    await wait(800);
    await page.keyboard.press("Space");
  } else {
    await page.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), c.index, c.step);
  }
  await wait(3000);
  const v = await page.evaluate((id, src) => {
    const el = [...document.getElementById(id).querySelectorAll("video")].find((x) => x.getAttribute("src") === src);
    return {
      at: window.stage.state,
      size: `${el.videoWidth}x${el.videoHeight}`,
      duration: Math.round(el.duration * 10) / 10,
      time: Math.round(el.currentTime * 10) / 10,
      autoplay: el.hasAttribute("data-autoplay"),
      muted: el.muted,
      paused: el.paused,
      error: el.error?.code ?? null,
    };
  }, c.id, c.src);
  // One more press: a clip still on screen plays on; one that left must have stopped.
  await page.keyboard.press("Space");
  await wait(1500);
  const after = await page.evaluate((id, src) => {
    const el = [...document.getElementById(id).querySelectorAll("video")].find((x) => x.getAttribute("src") === src);
    return { stillShown: window.stage.state.id === id && !el.closest("[data-off]"), paused: el.paused };
  }, c.id, c.src);
  const decoded = v.size !== "0x0" && v.error === null;
  const plays = !v.autoplay || (v.time >= 1.5 && !v.paused);
  const stops = after.stillShown || after.paused;
  const ok = decoded && plays && stops && !errors.length;
  if (!ok) failed++;
  const note = decoded && v.size !== "1920x1080" ? " (not 1920x1080: check that it fills its slide)" : "";
  console.log(`${ok ? "OK  " : "FAIL"} ${c.id}: ${c.src}${note} ${JSON.stringify({ ...v, after, errors })}`);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
