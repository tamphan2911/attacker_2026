// Temporary branch for the read-only season preview. No Next server, migrations,
// storage access, account routes, or database dependencies are started.
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import { extname } from "node:path";
import { pathToFileURL } from "node:url";

const pages = new Map([
  ["/", ".next/server/app/index.html"],
  ["/organizer/seasons/2026", ".next/server/app/organizer/seasons/2026.html"],
  ["/icon.png", "src/app/icon.png"],
  ["/apple-icon.png", "src/app/apple-icon.png"],
  ...["attacker-flight.png", "attacker-2027.svg", "attacker-2027-white.svg"].map(name => ["/" + name, "public/" + name]),
]);
const types = {
  ".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8", ".woff2": "font/woff2",
  ".png": "image/png", ".svg": "image/svg+xml",
};

export function resource(url) {
  const pathname = url.split("?")[0];
  const page = pages.get(pathname);
  if (page) return page;
  if (/^\/_next\/static\/(?:chunks|media)\/[\w.~%-]+\.(?:css|js|woff2)$/.test(pathname)) {
    return ".next/" + pathname.slice("/_next/".length);
  }
}

export async function serve(req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.writeHead(405, { Allow: "GET, HEAD" }).end();
    return;
  }
  if (req.url === "/api/health") {
    res.writeHead(200, { "Content-Type": "application/json" }).end('{"ok":true,"mode":"prelaunch"}');
    return;
  }
  const file = resource(req.url);
  if (!file) {
    if (req.url.startsWith("/competition/") || req.url === "/competition" || req.url === "/organizer") {
      res.writeHead(302, { Location: "/" }).end();
    } else res.writeHead(404).end();
    return;
  }
  const info = await stat(file).catch(() => null);
  if (!info?.isFile()) {
    res.writeHead(404).end();
    return;
  }
  if (file.startsWith(".next/static/")) res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
  res.writeHead(200, { "Content-Type": types[extname(file)], "Content-Length": info.size });
  if (req.method === "HEAD") res.end();
  else createReadStream(file).on("error", () => res.destroy()).pipe(res);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const file of pages.values()) await stat(file);
  createServer(serve).listen(Number(process.env.PORT || 3000), process.env.RAILWAY_SERVICE_ID ? "0.0.0.0" : "127.0.0.1");
}
