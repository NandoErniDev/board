import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const source = resolve("node_modules/@excalidraw/excalidraw/dist/prod/fonts");
const target = resolve("public/fonts");

if (!existsSync(source)) {
  console.warn("[assets] Excalidraw fonts not found; skipping self-hosting copy.");
  process.exit(0);
}

function copyDirectory(from, to) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from)) {
    const sourcePath = join(from, entry);
    const targetPath = join(to, entry);
    if (statSync(sourcePath).isDirectory()) {
      copyDirectory(sourcePath, targetPath);
    } else {
      copyFileSync(sourcePath, targetPath);
    }
  }
}

copyDirectory(source, target);
console.log("[assets] Excalidraw fonts copied to public/fonts.");
