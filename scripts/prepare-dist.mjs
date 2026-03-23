import { cpSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const dist = resolve(root, "dist");

mkdirSync(dist, { recursive: true });
mkdirSync(resolve(dist, "app"), { recursive: true });

cpSync(resolve(root, "index.html"), resolve(dist, "index.html"), { force: true });
cpSync(resolve(root, "styles.css"), resolve(dist, "styles.css"), { force: true });
cpSync(resolve(root, "app", "main.js"), resolve(dist, "app", "main.js"), { force: true });
