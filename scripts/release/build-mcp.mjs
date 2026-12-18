import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail } from "./paths.mjs";

export const BUNDLE_CONFIG = join("src-tauri", "tauri.bundle.conf.json");

export function buildMcpSidecar(triple) {
  const result = spawnSync("cargo", ["build", "-p", "folio-mcp", "--release", "--target", triple], { cwd: ROOT, stdio: "inherit" });
  if (result.status !== 0) fail(`cargo build -p folio-mcp --target ${triple} failed`);
  const suffix = triple.includes("windows") ? ".exe" : "";
  const binariesDir = join(ROOT, "src-tauri", "binaries");
  mkdirSync(binariesDir, { recursive: true });
  copyFileSync(join(ROOT, "target", triple, "release", `folio-mcp${suffix}`), join(binariesDir, `folio-mcp-${triple}${suffix}`));
  console.log(`✔ folio-mcp for ${triple} is ready to bundle`);
}

if (import.meta.main) {
  const triple = process.argv[2];
  if (!triple) fail("usage: bun scripts/release/build-mcp.mjs <target triple>");
  buildMcpSidecar(triple);
}
