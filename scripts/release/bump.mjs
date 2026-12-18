import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail } from "./paths.mjs";
import { isValidVersion, setCargoVersion, setJsonVersion } from "./version-files.mjs";

const version = process.argv[2] ?? "";
if (!isValidVersion(version)) fail("usage: bun run release:bump <x.y.z[-pre]>");

function rewrite(relativePath, change) {
  const path = join(ROOT, relativePath);
  writeFileSync(path, change(readFileSync(path, "utf8"), version));
  console.log(`✔ ${relativePath} → ${version}`);
}

rewrite("package.json", setJsonVersion);
rewrite("src-tauri/tauri.conf.json", setJsonVersion);
rewrite("src-tauri/Cargo.toml", setCargoVersion);
console.log("Run cargo build once so Cargo.lock picks up the new version, then commit.");
