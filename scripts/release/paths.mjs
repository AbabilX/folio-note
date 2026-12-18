import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const RELEASE_DIR = join(ROOT, "release");
export const MANIFEST_PATH = join(RELEASE_DIR, "latest.json");

export function packageVersion() {
  return JSON.parse(readFileSync(join(ROOT, "package.json"), "utf8")).version;
}

export function sha256Of(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

export function sizeOf(path) {
  return statSync(path).size;
}

export function fail(message) {
  console.error(`✘ ${message}`);
  process.exit(1);
}

export function productName() {
  return JSON.parse(readFileSync(join(ROOT, "src-tauri/tauri.conf.json"), "utf8")).productName;
}
