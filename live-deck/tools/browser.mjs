// SPDX-License-Identifier: Apache-2.0
// Opens the browser the deck's tools drive: Edge or Chrome, headless, through
// puppeteer-core, which drives an installed browser and downloads none. hub/live-deck
// pins it: run `npm ci` there once, and point PUPPETEER_CORE_FROM at that folder. A
// talk can instead install its own copy, in its folder or any folder above the deck:
//   npm install --no-save puppeteer-core@25.19.0   (the version these tools were tested with)
// Set PUPPETEER_EXECUTABLE_PATH to use another Chromium browser.
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const BROWSERS = [
  process.env.PUPPETEER_EXECUTABLE_PATH,
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/microsoft-edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);

const INSTALL =
  "run `npm ci` in hub/live-deck and set PUPPETEER_CORE_FROM to that folder, or run `npm install --no-save puppeteer-core@25.19.0` in the talk's folder";

async function loadPuppeteer() {
  try {
    return (await import("puppeteer-core")).default;
  } catch (err) {
    if (err?.code !== "ERR_MODULE_NOT_FOUND") throw err;
  }
  const from = process.env.PUPPETEER_CORE_FROM;
  if (!from) {
    throw new Error(`puppeteer-core is not installed: ${INSTALL}`);
  }
  let entry;
  try {
    entry = createRequire(join(resolve(from), "package.json")).resolve("puppeteer-core");
  } catch {
    throw new Error(`PUPPETEER_CORE_FROM is ${from}, but its node_modules has no puppeteer-core: ${INSTALL}`);
  }
  return (await import(pathToFileURL(entry).href)).default;
}

export async function launch(options = {}) {
  const puppeteer = await loadPuppeteer();
  const executablePath = BROWSERS.find((p) => existsSync(p));
  if (!executablePath) throw new Error("No Edge or Chrome found; set PUPPETEER_EXECUTABLE_PATH");
  return puppeteer.launch({ executablePath, headless: true, ...options });
}
