// SPDX-License-Identifier: Apache-2.0
// Renders the pages of the deck's PDF in Edge or Chrome (tools/browser.mjs): every
// slide once, at its last step, printed by the browser, so the text stays text. Writes:
//   out/pdf/NN-<slide>.pdf   the slide as one 13.33 x 7.5 in page (16:9)
//   out/pdf/NN-<slide>.png   the same state as a 1920 x 1080 screenshot, to check the page by
//   out/pdf/pages.json       the browser, the pages in order, console errors
// ../tools/make-pdf.py joins the pages into one PDF and checks each against its screenshot.
// The deck runs in ?static mode: no motion, and counters and typing show their end. Each GIF
// shows its last frame, at full size; a clip shows its poster, or its first frame when it
// has none.
// Usage: node tools/export-pdf.mjs [--deck <folder>] [--only <slide-id>[,<slide-id>]]
//   --deck renders another copy of this deck, such as the shared copy with the original
//   recordings; the pages are still written here.
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const option = (name) => (argv.includes(name) ? argv[argv.indexOf(name) + 1] : null);
const deckDir = resolve(option("--deck") || join(here, ".."));
const only = option("--only") ? option("--only").split(",") : null;
const outDir = join(here, "..", "out", "pdf");
if (!existsSync(join(deckDir, "index.html"))) throw new Error(`no index.html in ${deckDir}`);

const browser = await launch({
  args: ["--hide-scrollbars", "--force-color-profile=srgb", "--allow-file-access-from-files"],
  defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
});
const report = { browser: await browser.version(), recordings: [], pages: [], errors: [] };
const page = await browser.newPage();
page.on("console", (m) => {
  if (m.type() === "error" || m.type() === "warning") report.errors.push(`${m.type()}: ${m.text()}`);
});
page.on("pageerror", (e) => report.errors.push(`pageerror: ${e.message}`));
await page.goto(pathToFileURL(join(deckDir, "index.html")).href + "?static", { waitUntil: "load" });
await page.waitForFunction(() => document.documentElement.classList.contains("ready") && window.stage);
await page.evaluate(() => document.fonts.ready);
await page.emulateMediaType("screen");

// Each GIF stands still on its last frame, decoded from the file in the deck.
const gifs = await page.evaluate(() => [
  ...new Set([...document.querySelectorAll("img")].map((i) => (i.getAttribute("src") || "").split("?")[0]).filter((s) => /\.gif$/i.test(s))),
]);
for (const src of gifs) {
  const b64 = readFileSync(join(deckDir, src)).toString("base64");
  const still = await page.evaluate(
    async (src, b64) => {
      const decoder = new ImageDecoder({ data: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), type: "image/gif" });
      await decoder.tracks.ready;
      await decoder.completed;
      const frames = decoder.tracks.selectedTrack.frameCount;
      const { image } = await decoder.decode({ frameIndex: frames - 1 });
      const canvas = document.createElement("canvas");
      canvas.width = image.displayWidth;
      canvas.height = image.displayHeight;
      canvas.getContext("2d").drawImage(image, 0, 0);
      image.close();
      decoder.close();
      const url = canvas.toDataURL("image/png");
      const imgs = [...document.querySelectorAll("img")].filter((i) => (i.getAttribute("src") || "").split("?")[0] === src);
      for (const img of imgs) img.src = url;
      await Promise.all(imgs.map((i) => i.decode()));
      return { src, frames, size: `${canvas.width} x ${canvas.height}` };
    },
    src,
    b64,
  );
  report.recordings.push(still);
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const slides = await page.evaluate(() => window.stage.list().map((s) => ({ ...s, title: document.getElementById(s.id).dataset.title || s.id })));
for (const s of slides) {
  if (only && !only.includes(s.id)) continue;
  const step = s.steps - 1;
  await page.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), s.index, step);
  // Wait until every image on the slide is decoded and every clip has its first frame.
  await page.evaluate(async (id) => {
    const slide = document.getElementById(id);
    const shown = (el) => !el.closest("[data-off]");
    await Promise.all([...slide.querySelectorAll("img")].filter(shown).map((i) => i.decode().catch(() => {})));
    await Promise.all(
      [...slide.querySelectorAll("video")].filter(shown).map((v) =>
        v.readyState >= 2 ? null : new Promise((r) => (v.addEventListener("loadeddata", r, { once: true }), setTimeout(r, 8000))),
      ),
    );
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, s.id);
  const name = `${String(s.index + 1).padStart(2, "0")}-${s.id}`;
  writeFileSync(join(outDir, name + ".png"), await page.screenshot());
  // 1280 x 720 px at 2/3 scale: the deck's 1920 x 1080 layout on a 16:9 page of 960 x 540 pt.
  const pdf = await page.pdf({
    width: "1280px",
    height: "720px",
    scale: 2 / 3,
    printBackground: true,
    margin: { top: 0, right: 0, bottom: 0, left: 0 },
    pageRanges: "1",
  });
  writeFileSync(join(outDir, name + ".pdf"), pdf);
  report.pages.push({ n: s.index + 1, id: s.id, step, title: s.title, file: name });
}

writeFileSync(join(outDir, "pages.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ browser: report.browser, recordings: report.recordings, pages: report.pages.length, errors: report.errors.slice(0, 20) }, null, 1));
await browser.close();
