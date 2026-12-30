import http from "node:http";
import { createReadStream } from "node:fs";
import fs from "node:fs/promises";
import path from "node:path";

// 使用真实静态文件语义，禁止用 SPA rewrite 掩盖部署路径问题。
const root = path.resolve("build/client");
const port = Number(process.env.PORT || 4173);
const mediaTypes = { ".m4a": "audio/mp4" };
const mime = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".gif": "image/gif", ".woff": "font/woff", ".woff2": "font/woff2", ".ttf": "font/ttf", ".wasm": "application/wasm", ".data": "text/x-script; charset=utf-8" };
http.createServer(async (request, response) => {
  if (!["GET", "HEAD"].includes(request.method || "")) { response.writeHead(405).end(); return; }
  let pathname;
  try { pathname = decodeURIComponent(new URL(request.url || "/", "http://localhost").pathname); }
  catch { response.writeHead(400).end("Invalid URL"); return; }
  let filename = path.resolve(root, `.${pathname}`);
  if (filename !== root && !filename.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  try {
    const info = await fs.stat(filename);
    if (info.isDirectory()) {
      if (!pathname.endsWith("/")) { response.writeHead(301, { Location: `${pathname}/${new URL(request.url || "/", "http://localhost").search}` }).end(); return; }
      filename = path.join(filename, "index.html");
    }
    const mediaType = mediaTypes[path.extname(filename)];
    if (mediaType) {
      const { size } = info;
      const range = request.headers.range;
      const match = range?.match(/^bytes=(\d*)-(\d*)$/);
      const start = !match ? 0 : match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
      const end = match?.[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
      if ((range && !match) || start > end || start >= size) {
        response.writeHead(416, { "Content-Range": `bytes */${size}` }).end();
        return;
      }
      response.writeHead(match ? 206 : 200, {
        "Content-Type": mediaType, "Accept-Ranges": "bytes", "Content-Length": end - start + 1,
        ...(match ? { "Content-Range": `bytes ${start}-${end}/${size}` } : {}),
      });
      if (request.method === "HEAD") { response.end(); return; }
      const stream = createReadStream(filename, { start, end });
      response.on("close", () => stream.destroy());
      stream.on("error", () => response.destroy()).pipe(response);
      return;
    }
    const bytes = await fs.readFile(filename);
    response.writeHead(200, { "Content-Type": mime[path.extname(filename)] || "application/octet-stream", "Content-Length": bytes.length });
    response.end(request.method === "HEAD" ? undefined : bytes);
  } catch {
    const bytes = await fs.readFile(path.join(root, "404.html")).catch(() => Buffer.from("Page not found"));
    response.writeHead(404, { "Content-Type": "text/html; charset=utf-8" });
    response.end(request.method === "HEAD" ? undefined : bytes);
  }
}).listen(port, "127.0.0.1", () => console.log(`Static React site: http://127.0.0.1:${port}/`));
