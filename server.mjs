import http from "node:http";
import { createReadStream, existsSync, statSync } from "node:fs";
import { extname, join, normalize } from "node:path";

const defaultHost = "127.0.0.1";
const defaultPort = Number(process.env.PORT || 4173);
const root = process.cwd();

const contentTypes = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".ts": "text/plain; charset=utf-8"
};

export function createStaticServer(host = defaultHost, port = defaultPort) {
  const server = http.createServer((req, res) => {
    const rawUrl = req.url === "/" ? "/index.html" : req.url || "/index.html";
    const safePath = normalize(rawUrl).replace(/^(\.\.[/\\])+/, "");
    const filePath = join(root, safePath);

    if (!existsSync(filePath) || statSync(filePath).isDirectory()) {
      res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
      res.end("Not found");
      return;
    }

    res.writeHead(200, {
      "Content-Type": contentTypes[extname(filePath)] || "application/octet-stream",
      "Cache-Control": "no-store"
    });
    createReadStream(filePath).pipe(res);
  });

  return {
    host,
    port,
    server,
    listen() {
      return new Promise((resolve) => {
        server.listen(port, host, () => {
          console.log(`Obsi dev server running at http://${host}:${port}`);
          resolve(server);
        });
      });
    }
  };
}

if (process.argv[1] && process.argv[1].endsWith("server.mjs")) {
  createStaticServer().listen();
}
