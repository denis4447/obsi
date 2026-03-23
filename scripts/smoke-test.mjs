import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import http from "node:http";
import { createStaticServer } from "../server.mjs";

const packageJson = JSON.parse(readFileSync(new URL("../package.json", import.meta.url)));
assert.equal(packageJson.name, "obsi");

const html = readFileSync(new URL("../index.html", import.meta.url), "utf8");
assert.match(html, /id="editor-input"/);
assert.match(html, /id="preview"/);

const css = readFileSync(new URL("../styles.css", import.meta.url), "utf8");
assert.match(css, /--teal/);

const app = createStaticServer("127.0.0.1", 4173);
await app.listen();

const response = await new Promise((resolve, reject) => {
  const req = http.get("http://127.0.0.1:4173/index.html", (res) => {
    let body = "";
    res.setEncoding("utf8");
    res.on("data", (chunk) => {
      body += chunk;
    });
    res.on("end", () => resolve({ statusCode: res.statusCode, body }));
  });
  req.on("error", reject);
});

assert.equal(response.statusCode, 200);
assert.match(response.body, /Obsi/);
app.server.close();
console.log("Smoke test passed");
