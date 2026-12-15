// SPDX-License-Identifier: Apache-2.0
// Local-only inbox: the browser posts files here and they are saved under ../inbox.
// Used to bring screenshots and photos from Chrome into this folder.
// Usage: node tools/inbox-server.mjs [port]   (binds 127.0.0.1 only)
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, "..", "inbox");
const PORT = Number(process.argv[2] || 47811);
// Only this machine's own pages may use it: a page from another site cannot post files into
// the inbox, and a name that resolves to 127.0.0.1 cannot read the capture pages.
const HOSTS = new Set([`127.0.0.1:${PORT}`, `localhost:${PORT}`]);
const ORIGINS = new Set([...HOSTS].map((h) => "http://" + h));
fs.mkdirSync(ROOT, { recursive: true });

const clean = (name) =>
  String(name || "upload.bin")
    .replace(/\\/g, "/")
    .split("/")
    .map((p) => p.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^\.+/, ""))
    .filter(Boolean)
    .join("/") || "upload.bin";

const uploader = `
<form id="up" style="position:fixed;left:12px;bottom:12px;font:14px system-ui;color:#ccc">
  <input id="f" type="file" multiple>
  <span id="log"></span>
</form>
<script>
const f = document.getElementById("f"), log = document.getElementById("log");
f.addEventListener("change", async () => {
  for (const file of f.files) {
    const r = await fetch("/save?name=" + encodeURIComponent(file.name), { method: "POST", body: file });
    log.textContent += " " + (await r.text());
  }
  f.value = "";
});
</script>`;

function pageFor(name) {
  const file = path.join(HERE, "pages", name + ".html");
  if (!fs.existsSync(file)) return null;
  return fs.readFileSync(file, "utf8").replace("</body>", uploader + "</body>");
}

http
  .createServer((req, res) => {
    if (!HOSTS.has(req.headers.host) || (req.headers.origin && !ORIGINS.has(req.headers.origin))) {
      res.writeHead(403);
      return res.end("forbidden");
    }
    const u = new URL(req.url, "http://127.0.0.1");
    if (req.method === "POST" && u.pathname === "/save") {
      const rel = clean(u.searchParams.get("name"));
      const out = path.join(ROOT, rel);
      if (!out.startsWith(ROOT)) { res.writeHead(400); return res.end("bad name"); }
      fs.mkdirSync(path.dirname(out), { recursive: true });
      const ws = fs.createWriteStream(out);
      req.pipe(ws);
      ws.on("finish", () => { res.writeHead(200, { "content-type": "text/plain" }); res.end("saved " + rel + " (" + fs.statSync(out).size + " bytes)"); });
      ws.on("error", (e) => { res.writeHead(500); res.end(String(e)); });
      return;
    }
    if (req.method === "GET") {
      const name = u.pathname === "/" ? "index" : u.pathname.replace(/^\/+/, "").replace(/[^A-Za-z0-9_-]/g, "");
      const html = pageFor(name) ?? (name === "index" ? `<!doctype html><body style="background:#111">${uploader}</body>` : null);
      if (html) { res.writeHead(200, { "content-type": "text/html; charset=utf-8" }); return res.end(html); }
    }
    res.writeHead(404); res.end("not found");
  })
  .listen(PORT, "127.0.0.1", () => console.log("inbox on http://127.0.0.1:" + PORT + " -> " + ROOT));
