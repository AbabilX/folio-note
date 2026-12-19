import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { envValue } from "./env.mjs";
import { macEntry, stableName } from "./manifest.mjs";
import { BUNDLE_CONFIG, buildMcpSidecar } from "./build-mcp.mjs";
import { buildClaudeBundle } from "./build-claude-bundle.mjs";
import { DEFAULT_PUBLIC_BASE } from "./r2-layout.mjs";
import { RELEASE_DIR, ROOT, fail, packageVersion, productName, sha256Of, sizeOf } from "./paths.mjs";
import { addPlatforms, prepareReleaseFolder } from "./release-folder.mjs";

const TRIPLES = { "darwin-aarch64": "aarch64-apple-darwin", "darwin-x86_64": "x86_64-apple-darwin" };
const skipBuild = process.argv.includes("--skip-build");
const bothArches = process.argv.includes("--both");

function run(command, args) {
  const result = spawnSync(command, args, { cwd: ROOT, stdio: "inherit" });
  if (result.status !== 0) fail(`${command} ${args.join(" ")} failed`);
}

function installedRustTargets() {
  const result = spawnSync("rustup", ["target", "list", "--installed"], { encoding: "utf8" });
  return result.status === 0 ? result.stdout.split("\n").map((line) => line.trim()) : [];
}

function wantedPlatforms() {
  const host = process.arch === "arm64" ? "darwin-aarch64" : "darwin-x86_64";
  if (!bothArches) return [host];
  const other = host === "darwin-aarch64" ? "darwin-x86_64" : "darwin-aarch64";
  if (installedRustTargets().includes(TRIPLES[other])) return [host, other];
  console.warn(`! ${TRIPLES[other]} is not installed (rustup target add ${TRIPLES[other]}); building ${host} only`);
  return [host];
}

function collectPlatform(version, platform) {
  const bundleDir = join(ROOT, "target", TRIPLES[platform], "release", "bundle");
  if (!skipBuild) {
    buildMcpSidecar(TRIPLES[platform]);
    buildClaudeBundle(TRIPLES[platform]);
    run("bun", ["tauri", "build", "--bundles", "app,dmg", "--target", TRIPLES[platform], "--config", BUNDLE_CONFIG]);
  }
  const appName = `${productName()}.app`;
  const appPath = join(bundleDir, "macos", appName);
  const dmgDir = join(bundleDir, "dmg");
  const dmg = existsSync(dmgDir) && readdirSync(dmgDir).find((name) => name.endsWith(".dmg") && name.includes(version));
  if (!existsSync(appPath)) fail(`no ${appName} in ${bundleDir}/macos`);
  if (!dmg) fail(`no ${version} .dmg in ${dmgDir}`);
  const archive = stableName(version, platform, ".app.zip");
  const dmgName = stableName(version, platform, ".dmg");
  const archivePath = join(RELEASE_DIR, archive);
  rmSync(archivePath, { force: true });
  run("ditto", ["-c", "-k", "--keepParent", appPath, archivePath]);
  copyFileSync(join(dmgDir, dmg), join(RELEASE_DIR, dmgName));
  const base = envValue("R2_CUSTOM_URL") || DEFAULT_PUBLIC_BASE;
  console.log(`✔ ${platform}: release/${archive}, release/${dmgName}`);
  return macEntry({ base, version, archive, sha256: sha256Of(archivePath), dmg: dmgName, dmgSize: sizeOf(join(RELEASE_DIR, dmgName)) });
}

const version = packageVersion();
prepareReleaseFolder(version);
const platforms = {};
for (const platform of wantedPlatforms()) platforms[platform] = collectPlatform(version, platform);
addPlatforms(version, platforms);
console.log(`✔ release/latest.json now lists ${version}`);
