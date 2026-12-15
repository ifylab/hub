// SPDX-License-Identifier: Apache-2.0
// Renders the deck for review in Edge or Chrome (tools/browser.mjs). Writes:
//   out/steps/NN-<slide>-<step>.png   every step at rest (the deck in ?static mode)
//   out/steps.png                    all steps on one contact sheet
//   out/films/NN-<from>-to-<to>.png  each transition as a filmstrip: every
//                                    animation (view transition pseudo-elements,
//                                    CSS transitions) paused and seeked to fixed times
//   out/report.json                  the browser, console errors, view-transition failures,
//                                    and the animations caught in each film
// Usage: node tools/capture.mjs [--only <slide-id>[,<slide-id>]] [--no-films] [--no-steps]
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { launch } from "./browser.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const deckDir = join(here, "..");
const outDir = join(deckDir, "out");
const deckUrl = pathToFileURL(join(deckDir, "index.html")).href;
const argv = process.argv.slice(2);
const only = argv.includes("--only") ? argv[argv.indexOf("--only") + 1].split(",") : null;
const doFilms = !argv.includes("--no-films");
const doSteps = !argv.includes("--no-steps");
const TIMES = [0, 100, 200, 320, 440, 580, 760, 1100];

const browser = await launch({
  args: ["--hide-scrollbars", "--force-color-profile=srgb", "--allow-file-access-from-files"],
  defaultViewport: { width: 1920, height: 1080, deviceScaleFactor: 1 },
});
const report = { browser: await browser.version(), errors: [], vtFailures: [], films: [], steps: 0 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openPage(url) {
  const page = await browser.newPage();
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning") report.errors.push(`${m.type()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => report.errors.push(`pageerror: ${e.message}`));
  await page.goto(url, { waitUntil: "load" });
  await page.waitForFunction(() => document.documentElement.classList.contains("ready") && window.stage);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function sheet(page, images, cols, cellW, labels, title) {
  const cellH = Math.round((cellW * 9) / 16);
  const html = `<!doctype html><html><body style="margin:0;background:#111;font:16px system-ui;color:#ddd">
    <div style="padding:10px 12px;font-size:18px">${title}</div>
    <div style="display:grid;grid-template-columns:repeat(${cols},${cellW}px);gap:10px;padding:0 12px 12px">
    ${images
      .map(
        (b64, i) => `<figure style="margin:0"><img src="data:image/png;base64,${b64}" style="width:${cellW}px;height:${cellH}px;display:block;background:#000">
        <figcaption style="padding:4px 0 0">${labels[i]}</figcaption></figure>`,
      )
      .join("")}</div></body></html>`;
  const p = await browser.newPage();
  const rows = Math.ceil(images.length / cols);
  await p.setViewport({ width: cols * (cellW + 10) + 14, height: rows * (cellH + 34) + 50, deviceScaleFactor: 1 });
  await p.setContent(html, { waitUntil: "load" });
  const buf = await p.screenshot({ fullPage: true });
  await p.close();
  return buf;
}

rmSync(outDir, { recursive: true, force: true });
mkdirSync(join(outDir, "steps"), { recursive: true });
mkdirSync(join(outDir, "films"), { recursive: true });

// 1. Every step at rest.
// The live page runs with ?noloop: a looping slide (data-loop) is filmed step by
// step, as by hand, and no loop timer moves the deck while a film is taken.
const live = await openPage(deckUrl.replace("index.html", "index.html?noloop"));
const list = await live.evaluate(() => window.stage.list());
const states = list.flatMap((s) => Array.from({ length: s.steps }, (_, k) => ({ ...s, k })));
if (doSteps) {
  const still = await openPage(deckUrl.replace("index.html", "index.html?static"));
  const all = [];
  const labels = [];
  for (const [n, s] of states.entries()) {
    if (only && !only.includes(s.id)) continue;
    await still.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), s.index, s.k);
    await sleep(120);
    const buf = await still.screenshot();
    writeFileSync(join(outDir, "steps", `${String(n + 1).padStart(2, "0")}-${s.id}-${s.k}.png`), buf);
    all.push(buf.toString("base64"));
    labels.push(`${n + 1}. ${s.id} / step ${s.k}`);
    report.steps++;
  }
  writeFileSync(join(outDir, "steps.png"), await sheet(still, all, 4, 460, labels, "Every step at rest"));
  await still.close();
}

// 2. Each transition as a filmstrip.
if (doFilms) {
  for (let n = 0; n < states.length - 1; n++) {
    const a = states[n];
    const b = states[n + 1];
    if (only && !only.includes(a.id) && !only.includes(b.id)) continue;
    await live.evaluate((i, k) => window.stage.go(i, k, { instant: true, force: true }), a.index, a.k);
    await sleep(700);
    const kind = await live.evaluate(() => {
      window.__t = window.stage.next();
      return window.__t ? "view transition" : "plain";
    });
    const count = await live.evaluate(async () => {
      if (window.__t) {
        try {
          await window.__t.ready;
        } catch (e) {
          return "failed: " + e.message;
        }
      }
      // Finished animations (earlier steps' entrances) stay finished: seeking them
      // would make items already on screen seem to enter again.
      window.__anims = document.getAnimations().filter((x) => x.playState !== "finished");
      for (const x of window.__anims) x.pause();
      return window.__anims.length;
    });
    if (typeof count === "string") report.vtFailures.push(`${a.id}/${a.k} -> ${b.id}/${b.k}: ${count}`);
    const frames = [];
    for (const ms of TIMES) {
      await live.evaluate((t) => {
        for (const x of window.__anims || []) x.currentTime = t;
      }, ms);
      await sleep(40);
      frames.push((await live.screenshot()).toString("base64"));
    }
    await live.evaluate(() => {
      for (const x of window.__anims || []) {
        try {
          x.finish();
        } catch {}
      }
    });
    const name = `${String(n + 1).padStart(2, "0")}-${a.id}-${a.k}-to-${b.id}-${b.k}`;
    writeFileSync(
      join(outDir, "films", name + ".png"),
      await sheet(live, frames, 4, 460, TIMES.map((t) => `${t} ms`), `${a.id} / ${a.k}  ->  ${b.id} / ${b.k}  (${kind}, ${count} animations)`),
    );
    report.films.push({ name, kind, animations: count });
    await sleep(200);
  }
}

writeFileSync(join(outDir, "report.json"), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ browser: report.browser, steps: report.steps, films: report.films.length, errors: report.errors.slice(0, 20), vtFailures: report.vtFailures }, null, 1));
await browser.close();
