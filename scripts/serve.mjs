// Minimal static server for the website at the repository root (no dependencies). Usage: node scripts/serve.mjs [port]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { join, extname, normalize, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.argv[2] || process.env.PORT || 3017);
const types = {
  ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8", ".json": "application/json", ".svg": "image/svg+xml", ".webp": "image/webp",
  ".jpg": "image/jpeg", ".png": "image/png", ".ico": "image/x-icon", ".woff2": "font/woff2",
};

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    path = normalize(path).replace(/^(\.\.[/\\])+/, "");
    let file = join(root, path);
    if (!file.startsWith(root)) throw new Error("outside");
    let s = await stat(file).catch(() => null);
    if (s?.isDirectory()) { file = join(file, "index.html"); s = await stat(file).catch(() => null); }
    if (!s) {
      const body = await readFile(join(root, "404.html"));
      res.writeHead(404, { "content-type": types[".html"], "x-robots-tag": "noindex" });
      return res.end(body);
    }
    const ext = extname(file);
    res.writeHead(200, {
      "content-type": types[ext] || "application/octet-stream",
      "cache-control": "no-cache",
      "x-robots-tag": "noindex",
    });
    res.end(await readFile(file));
  } catch {
    res.writeHead(500); res.end("Erreur");
  }
}).listen(port, () => console.log(`Le Coin Immobilier — http://localhost:${port}`));
