// SPDX-License-Identifier: Apache-2.0
// Saves lossless PNG frames of a video at given times, for posters and stills.
// Usage: node tools/clip-stills.mjs <out folder> clip.mp4:t1,t2 clip2.mp4:t1 ...
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import { join, basename } from "node:path";
import { pathToFileURL } from "node:url";
import { launch } from "../deck/tools/browser.mjs";
const [out, ...specs] = process.argv.slice(2);
mkdirSync(out, { recursive: true });
const html = join(out, "_frame.html");
writeFileSync(html, '<!doctype html><body style="margin:0;background:#000"><video id="v" muted style="width:1920px;height:1080px;display:block"></video></body>');
const browser = await launch({ defaultViewport: { width: 1920, height: 1080 } });
const page = await browser.newPage();
for (const spec of specs) {
  const [file, ts] = spec.split(/:(?=[\d.,]+$)/);
  await page.goto(pathToFileURL(html).href);
  await page.evaluate(async (u) => {
    const v = document.getElementById("v");
    v.src = u;
    await new Promise((res, rej) => { v.onloadeddata = res; v.onerror = () => rej(new Error("load")); });
  }, pathToFileURL(file).href);
  for (const t of ts.split(",").map(Number)) {
    await page.evaluate(async (t) => {
      const v = document.getElementById("v");
      await new Promise((res) => { v.onseeked = res; v.currentTime = t; });
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    }, t);
    const name = `${basename(file, ".mp4")}-t${t}.png`;
    await page.screenshot({ path: join(out, name), type: "png" });
    console.log(name);
  }
}
await browser.close();
rmSync(html); // the page the frames were taken from
