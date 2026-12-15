// SPDX-License-Identifier: Apache-2.0
// Makes the starter deck's sample clip, assets/media/clip.mp4 (1920 x 1080, 8 s, H.264), and
// its poster, clip-poster.jpg (the first frame): a made-up run drawn on a canvas, recorded by
// headless Edge or Chrome with MediaRecorder. An MP4 recorded this way carries its duration
// and seeks; a WebM from MediaRecorder has no duration until it has played through.
// Usage (from hub/live-deck; puppeteer-core as tools/browser.mjs describes):
//   node maintain/make-starter-clip.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const deck = new URL("../starter/", import.meta.url);
const { launch } = await import(new URL("../tools/browser.mjs", import.meta.url).href);
const fontB64 = readFileSync(fileURLToPath(new URL("../themes/plain/fonts/InterVariable.woff2", import.meta.url))).toString("base64");
const media = new URL("assets/media/", deck);

const browser = await launch({ args: ["--allow-file-access-from-files", "--autoplay-policy=no-user-gesture-required"] });
const page = await browser.newPage();
await page.goto(new URL("index.html", deck).href + "?static"); // any file:// page will do
const made = await page.evaluate(async (fontB64) => {
  const bytes = Uint8Array.from(atob(fontB64), (c) => c.charCodeAt(0));
  const face = new FontFace("ClipInter", bytes.buffer, { weight: "100 900" });
  await face.load();
  document.fonts.add(face);

  const W = 1920;
  const H = 1080;
  const SECONDS = 8;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d");
  const font = (w, px) => `${w} ${px}px ClipInter`;
  const box = (x, y, w, h, r, fill) => {
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fillStyle = fill;
    g.fill();
  };
  const ROWS = ["Monthly summary", "Site visit notes", "Budget check", "Quarterly review"];
  const draw = (t) => {
    g.fillStyle = "#0b1220";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#f8fafc";
    g.font = font(650, 48);
    g.fillText("The run, as a clip", 96, 140);
    g.fillStyle = "#a7b2c1";
    g.font = font(400, 28);
    g.fillText("Made-up content, drawn on a canvas and recorded by the browser", 96, 192);
    g.font = font(600, 26);
    const pill = "Sped up 4x";
    const pw = g.measureText(pill).width + 44;
    box(W - 96 - pw, 100, pw, 52, 26, "#1f2a3d");
    g.fillStyle = "#f8fafc";
    g.fillText(pill, W - 96 - pw + 22, 135);
    // The window
    box(360, 260, 1200, 600, 20, "#ffffff");
    g.save();
    g.beginPath();
    g.roundRect(360, 260, 1200, 600, 20);
    g.clip();
    g.fillStyle = "#f3f5f8";
    g.fillRect(360, 260, 1200, 72);
    g.restore();
    g.fillStyle = "#1f2937";
    g.font = font(650, 30);
    g.fillText("Reports", 400, 307);
    g.font = font(400, 28);
    ROWS.forEach((row, k) => {
      if (t < 1 + 1.5 * k) return;
      const y = 352 + 76 * k;
      g.fillStyle = "#1f2937";
      g.fillText(row, 400, y + 48);
      g.fillStyle = "#e5e7eb";
      g.fillRect(400, y + 75, 1120, 2);
    });
    const p = Math.min(1, t / 7.2);
    box(400, 808, 1120, 16, 8, "#e5e7eb");
    box(400, 808, Math.max(16, 1120 * p), 16, 8, "#1d4ed8");
    if (t >= 7.2) {
      g.fillStyle = "#1d4ed8";
      g.font = font(650, 28);
      g.fillText("Done: four reports", 400, 784);
    }
    g.fillStyle = "#a7b2c1";
    g.font = font(500, 28);
    g.fillText(`0:0${Math.min(SECONDS, Math.floor(t))} / 0:0${SECONDS}`, 96, 1000);
  };

  draw(0);
  const poster = c.toDataURL("image/jpeg", 0.88);
  const type = ["video/mp4;codecs=avc1.640028", "video/mp4;codecs=avc1.4d0028", "video/mp4;codecs=avc1.42E028", "video/mp4"].find((x) =>
    MediaRecorder.isTypeSupported(x),
  );
  if (!type) return { error: "this browser cannot record MP4" };
  const rec = new MediaRecorder(c.captureStream(30), { mimeType: type, videoBitsPerSecond: 400000 });
  const parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  rec.start(500);
  const t0 = performance.now();
  await new Promise((done) => {
    const iv = setInterval(() => {
      const t = (performance.now() - t0) / 1000;
      draw(Math.min(SECONDS, t));
      if (t >= SECONDS + 0.2) {
        clearInterval(iv);
        done();
      }
    }, 33);
  });
  await new Promise((r) => {
    rec.onstop = r;
    rec.stop();
  });
  const buf = new Uint8Array(await new Blob(parts).arrayBuffer());
  let s = "";
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return { type, clip: btoa(s), poster: poster.split(",")[1] };
}, fontB64);
if (made.error) throw new Error(made.error);
const clipPath = fileURLToPath(new URL("clip.mp4", media));
writeFileSync(clipPath, Buffer.from(made.clip, "base64"));
writeFileSync(fileURLToPath(new URL("clip-poster.jpg", media)), Buffer.from(made.poster, "base64"));

// Play it back as the deck will: duration, size, and a seek to the start.
const check = await page.evaluate(async (src) => {
  const v = document.createElement("video");
  v.muted = true;
  v.src = src;
  await new Promise((r, j) => {
    v.onloadedmetadata = r;
    v.onerror = () => j(new Error("cannot load: " + v.error?.code));
  });
  const seek = await new Promise((r) => {
    v.onseeked = () => r(true);
    setTimeout(() => r(false), 3000);
    v.currentTime = 4;
  });
  return { duration: Math.round(v.duration * 100) / 100, size: `${v.videoWidth}x${v.videoHeight}`, seeks: seek };
}, pathToFileURL(clipPath).href);
console.log(JSON.stringify({ type: made.type, bytes: Buffer.from(made.clip, "base64").length, ...check }));
await browser.close();
