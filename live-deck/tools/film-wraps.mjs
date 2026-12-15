// SPDX-License-Identifier: Apache-2.0
// Films each loop's wrap (its last step back to its first) the way capture.mjs
// films a plain step: every running animation and transition paused and seeked
// to fixed times. Writes out/wraps/<slide>/N-<ms>ms.png.
// Usage (from deck/): node tools/film-wraps.mjs
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const url = pathToFileURL(join(here, "..", "index.html")).href + "?noloop";
const out = join(here, "..", "out", "wraps");
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const browser = await launch({
  args: ["--hide-scrollbars", "--force-color-profile=srgb", "--allow-file-access-from-files"],
  defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
});
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const TIMES = [0, 100, 200, 320, 440, 580, 760, 1100];
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
await page.goto(url, { waitUntil: "load" });
await page.waitForFunction(() => document.documentElement.classList.contains("ready") && window.stage);
await page.evaluate(() => document.fonts.ready);
const list = await page.evaluate(() => window.stage.list());
for (const s of list.filter((x) => x.loop)) {
  const steps = s.loop.split(/\s+/).map((r) => Number(r.split(":")[0]));
  const first = steps[0];
  const last = steps[steps.length - 1];
  await page.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), s.index, last);
  await sleep(1500);
  const n = await page.evaluate(
    (i, k) => {
      window.stage.go(i, k, { loop: true });
      window.__anims = document.getAnimations().filter((x) => x.playState !== "finished");
      for (const x of window.__anims) x.pause();
      return window.__anims.length;
    },
    s.index,
    first,
  );
  const dir = join(out, s.id);
  mkdirSync(dir);
  for (const [m, ms] of TIMES.entries()) {
    await page.evaluate((t) => {
      for (const x of window.__anims || []) x.currentTime = t;
    }, ms);
    await sleep(40);
    writeFileSync(join(dir, `${m}-${String(ms).padStart(4, "0")}ms.png`), await page.screenshot());
  }
  console.log(s.id, `wrap ${last} -> ${first}`, n, "animations");
}
console.log("errors", JSON.stringify(errors));
await browser.close();
