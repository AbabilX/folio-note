import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, realpathSync, rmSync, statSync } from "node:fs";
import { join } from "node:path";
import { ROOT, fail } from "./paths.mjs";

const HELPER_DIR = join(ROOT, "agent-helpers", "claude");
const HELPER_OUT = join(HELPER_DIR, "dist", "folio-claude.mjs");
const RUNTIME_DIR = join(ROOT, "src-tauri", "bundled", "runtime");

export function hostTripleFor(platform, arch) {
  if (platform === "darwin" && arch === "arm64") return "aarch64-apple-darwin";
  if (platform === "darwin" && arch === "x64") return "x86_64-apple-darwin";
  if (platform === "win32" && arch === "x64") return "x86_64-pc-windows-msvc";
  if (platform === "linux" && arch === "x64") return "x86_64-unknown-linux-gnu";
  return null;
}

export function bunBinaryName(triple) {
  return triple.includes("windows") ? "bun.exe" : "bun";
}

export function resolveBunSource({ triple, host, execPath, overridePath }) {
  const override = overridePath.trim();
  if (override) return override;
  if (host === triple && execPath) return execPath;
  throw new Error(
    `cannot bundle host Bun (${host ?? "unknown"}) for target ${triple}; set FOLIO_BUNDLE_BUN_PATH to a ${triple} bun binary`,
  );
}

function runBun(args, cwd) {
  const result = spawnSync(process.execPath, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) fail(`bun ${args.join(" ")} failed in ${cwd}`);
}

export function buildClaudeHelper() {
  runBun(["install", "--frozen-lockfile"], HELPER_DIR);
  runBun(["run", "build"], HELPER_DIR);
  if (!existsSync(HELPER_OUT) || statSync(HELPER_OUT).size === 0) {
    fail(`Claude helper bundle was not created at ${HELPER_OUT}`);
  }
  console.log("✔ folio-claude.mjs is ready to bundle");
}

export function stageBunRuntime(triple) {
  const host = hostTripleFor(process.platform, process.arch);
  const execPath = existsSync(process.execPath) ? realpathSync(process.execPath) : "";
  const source = resolveBunSource({
    triple,
    host,
    execPath,
    overridePath: process.env.FOLIO_BUNDLE_BUN_PATH ?? "",
  });
  if (!existsSync(source)) fail(`Bun binary not found at ${source}`);
  rmSync(RUNTIME_DIR, { recursive: true, force: true });
  mkdirSync(RUNTIME_DIR, { recursive: true });
  const destination = join(RUNTIME_DIR, bunBinaryName(triple));
  copyFileSync(source, destination);
  if (!triple.includes("windows")) chmodSync(destination, 0o755);
  console.log(`✔ bundled bun for ${triple} is ready`);
}

export function buildClaudeBundle(triple) {
  buildClaudeHelper();
  stageBunRuntime(triple);
}

if (import.meta.main) {
  const triple = process.argv[2];
  if (!triple) fail("usage: bun scripts/release/build-claude-bundle.mjs <target triple>");
  buildClaudeBundle(triple);
}
