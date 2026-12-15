// SPDX-License-Identifier: Apache-2.0
// Checks that each GIF marked data-restart (the run recordings) loads and starts again
// from its first frame each time its slide is shown again: the deck gives the image a
// new ?r= address on entry. Plays each slide for 12 s, leaves with Space, comes back
// with the left arrow. Saves the two views in out/recordings/ for a look.
// Usage (from deck/): node tools/check-recordings.mjs   (exit code 1 on a failure)
import { existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";

const deck = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(deck, "out", "recordings");
mkdirSync(out, { recursive: true });
const browser = await launch({ defaultViewport: { width: 1920, height: 1080 } });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const url = pathToFileURL(join(deck, "index.html")).href;

const first = await browser.newPage();
await first.goto(url);
await first.waitForFunction(() => document.documentElement.classList.contains("ready"));
const gifs = await first.evaluate(() =>
  [...document.querySelectorAll("img[data-restart]")].map((i) => ({ id: i.closest("section.slide").id, src: i.getAttribute("src") })),
);
await first.close();

let failed = 0;
for (const { id, src } of gifs) {
  if (!existsSync(join(deck, src))) {
    failed++;
    console.log(`FAIL ${id}: ${src} is missing; restore it first (see the talk's README.md)`);
    continue;
  }
  const page = await browser.newPage();
  const errors = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`${url}#${id}/0`);
  await page.waitForFunction(() => document.documentElement.classList.contains("ready"));
  await wait(12000);
  const img = `#${id} img[data-restart]`;
  const box = await page.evaluate((sel) => {
    const r = document.querySelector(sel).getBoundingClientRect();
    return r.width && r.height ? { x: r.x, y: r.y, width: r.width, height: r.height } : null;
  }, img);
  if (box) await page.screenshot({ path: join(out, `${id}-a-12s.png`), clip: box });
  const srcA = await page.evaluate((sel) => document.querySelector(sel).getAttribute("src"), img);
  await page.keyboard.press("Space");
  await wait(1500);
  await page.keyboard.press("ArrowLeft");
  await wait(600);
  if (box) await page.screenshot({ path: join(out, `${id}-b-back.png`), clip: box });
  const b = await page.evaluate((sel) => {
    const i = document.querySelector(sel);
    return { src: i.getAttribute("src"), w: i.naturalWidth, h: i.naturalHeight, state: window.stage.state };
  }, img);
  const restarted = b.src !== srcA && b.src.startsWith(src + "?r=") && b.state.id === id;
  const ok = restarted && b.w > 0 && b.h > 0 && !errors.length;
  if (!ok) failed++;
  console.log(`${ok ? "OK  " : "FAIL"} ${id} ${JSON.stringify({ src, size: `${b.w}x${b.h}`, restarted, errors })}`);
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
