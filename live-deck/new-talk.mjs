#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// Starts a talk: copies the engine, the starter deck, a theme, the deck's tools and the
// talk templates into a new folder, and records what it froze in VENDOR.json. The talk
// keeps these copies, so it opens later exactly as it was given.
//
// Usage: node new-talk.mjs <talk folder> --theme ify|plain
//   ify    the ifylab design system's tokens and fonts (run `npm ci` in ../design-system first)
//   plain  Inter, one accent, neutral greys
//
// The talk folder:
//   OUTLINE.md HANDOFF.md METHOD.md VENDOR.json
//   deck/    open deck/index.html; deck/tools/ renders and checks it, into deck/out/
//   tools/   the PDF, the share zip and the other talk-level scripts
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const HUB = dirname(HERE);
const KIT = join(HUB, "design-system");
const USAGE = "usage: node new-talk.mjs <talk folder> --theme ify|plain";

function fail(message) {
  console.error(message);
  process.exit(1);
}

const args = process.argv.slice(2);
const at = args.indexOf("--theme");
const theme = at === -1 ? null : args.splice(at, 2)[1];
if (args.length !== 1 || !["ify", "plain"].includes(theme)) fail(USAGE);
const TALK = resolve(args[0]);
if (existsSync(TALK) && readdirSync(TALK).length) fail(`${TALK} is not empty; new-talk never writes over a talk`);

const DECK = join(TALK, "deck");
const THEME_ASSETS = join(DECK, "assets", "theme");

// The ify theme's fonts: the families the kit's fonts.css imports from Fontsource,
// woff2 only, with each family's licence beside its files.
function copyKitFonts() {
  const modules = join(KIT, "node_modules");
  if (!existsSync(modules)) fail(`${KIT} has no node_modules: run \`npm ci\` there first`);
  const kitCss = readFileSync(join(KIT, "src", "foundation", "fonts.css"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const imports = [...kitCss.matchAll(/@import\s+["']([^"']+\.css)["']\s*;/g)].map((m) => m[1]);
  if (!imports.length) fail("the kit's fonts.css imports no font files");
  mkdirSync(join(THEME_ASSETS, "fonts"), { recursive: true });
  const out = [
    "/* The ifylab design system's fonts, as hub/design-system/src/foundation/fonts.css",
    "   imports them, copied by new-talk.mjs (woff2 only). Licences: fonts/*-LICENSE.txt. */",
  ];
  const fonts = [];
  for (const spec of imports) {
    const parts = spec.split("/");
    const name = spec.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
    const pkgDir = join(modules, ...name.split("/"));
    const pkg = JSON.parse(readFileSync(join(pkgDir, "package.json"), "utf8"));
    const licence = readFileSync(join(pkgDir, "LICENSE"), "utf8");
    if (!/SIL OPEN FONT LICENSE/i.test(licence)) fail(`${name} is not under the SIL Open Font License; check it before a deck ships it`);
    const short = name.split("/").pop();
    writeFileSync(join(THEME_ASSETS, "fonts", `${short}-LICENSE.txt`), licence);
    const files = [];
    const css = readFileSync(join(modules, ...spec.split("/")), "utf8").replace(/src:\s*([^;]+);/g, (_, list) => {
      const woff2 = list.split(/,\s*(?=url\()/).filter((s) => /\.woff2["']?\)/.test(s));
      if (!woff2.length) fail(`${spec}: an @font-face has no woff2 source`);
      const kept = woff2.map((s) =>
        s.replace(/url\(["']?\.\/files\/([^"')]+)["']?\)/, (m, file) => {
          files.push(file);
          return `url("fonts/${file}")`;
        }),
      );
      if (kept.some((s) => !s.includes('url("fonts/'))) fail(`${spec}: a font file is not under files/`);
      return `src: ${kept.join(", ")};`;
    });
    for (const file of files) copyFileSync(join(pkgDir, "files", file), join(THEME_ASSETS, "fonts", file));
    out.push("", `/* ${name} ${pkg.version} (${pkg.license}) */`, css.trim());
    fonts.push({ package: name, version: pkg.version, license: pkg.license, files: files.length });
  }
  writeFileSync(join(THEME_ASSETS, "fonts.css"), out.join("\n") + "\n");
  return fonts;
}

function walk(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

function git(...a) {
  try {
    return execFileSync("git", ["-C", HUB, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim();
  } catch {
    return null;
  }
}

function today() {
  const d = new Date();
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
}

// The deck: the starter, the engine beside it, the theme, the deck's tools.
mkdirSync(TALK, { recursive: true });
cpSync(join(HERE, "starter"), DECK, { recursive: true });
for (const file of ["stage.js", "stage.css", "presenter.js"]) copyFileSync(join(HERE, "engine", file), join(DECK, file));
copyFileSync(join(HERE, "themes", theme, "theme.css"), join(DECK, "theme.css"));
mkdirSync(THEME_ASSETS, { recursive: true });
let fonts = [];
if (theme === "plain") {
  cpSync(join(HERE, "themes", "plain", "fonts"), THEME_ASSETS, { recursive: true });
} else {
  copyFileSync(join(KIT, "src", "foundation", "tokens.css"), join(THEME_ASSETS, "tokens.css"));
  fonts = copyKitFonts();
  const wire = join(KIT, "dist", "wire.js");
  if (existsSync(wire)) copyFileSync(wire, join(THEME_ASSETS, "wire.js"));
}
cpSync(join(HERE, "tools"), join(DECK, "tools"), { recursive: true });

// The talk: its scripts and templates.
cpSync(join(HERE, "scripts"), join(TALK, "tools"), { recursive: true });
for (const file of ["OUTLINE.md", "HANDOFF.md", "METHOD.md"]) copyFileSync(join(HERE, "templates", file), join(TALK, file));

// VENDOR.json: where the frozen files came from, and a hash of each, so a later look can
// tell an engine change made in this talk from one made in the hub.
const frozen = [
  ...["stage.js", "stage.css", "presenter.js", "theme.css"].map((f) => join(DECK, f)),
  ...walk(THEME_ASSETS),
  ...walk(join(DECK, "tools")),
  ...walk(join(TALK, "tools")),
].sort();
const status = git("status", "--porcelain", "--", "live-deck", "design-system/src", "design-system/tokens");
const vendor = {
  source: "hub/live-deck",
  commit: git("rev-parse", "HEAD"),
  dirty: status === null ? null : status !== "",
  date: today(),
  theme,
  fonts,
  files: Object.fromEntries(
    frozen.map((f) => [relative(TALK, f).split(sep).join("/"), createHash("sha256").update(readFileSync(f)).digest("hex")]),
  ),
};
writeFileSync(join(TALK, "VENDOR.json"), JSON.stringify(vendor, null, 2) + "\n");

console.log(`Started ${TALK} (theme ${theme}, ${frozen.length} files frozen${vendor.dirty ? ", from uncommitted hub files" : ""}).
Next:
  open deck/index.html in Edge or Chrome (Space steps, S opens the presenter window)
  prove the loop, from deck/:  PUPPETEER_CORE_FROM=${HERE} node tools/capture.mjs
  write OUTLINE.md before the first slide`);
