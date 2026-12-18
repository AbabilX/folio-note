import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { envValue } from "./env.mjs";
import { mergeManifest, versionProblems } from "./manifest.mjs";
import { DEFAULT_PUBLIC_BASE, publicUrl, rootKey, versionedKey } from "./r2-layout.mjs";
import { RELEASE_DIR, ROOT, fail, packageVersion, sha256Of } from "./paths.mjs";
import { readPublicJson, uploadFile } from "./r2-client.mjs";
import { readLocalManifest } from "./release-folder.mjs";

const INSTALL_SCRIPTS = ["install.sh", "install.ps1"];
const dryRun = process.argv.includes("--dry-run");
const base = envValue("R2_CUSTOM_URL") || DEFAULT_PUBLIC_BASE;
const version = packageVersion();
const local = readLocalManifest() ?? fail("release/latest.json missing — run release:collect first");

function readVersions() {
  const tauriConf = JSON.parse(readFileSync(join(ROOT, "src-tauri/tauri.conf.json"), "utf8")).version;
  const cargo = readFileSync(join(ROOT, "src-tauri/Cargo.toml"), "utf8").match(/^version = "([^"]+)"$/m)?.[1];
  return { packageJson: version, tauriConf, cargo, manifest: local.version };
}

function fileNamesOf(entry) {
  return [entry.url_archive, entry.url_dmg, entry.url_installer].filter(Boolean).map((url) => url.split("/").pop());
}

function checkPlatformFiles(releaseFiles) {
  for (const [platform, entry] of Object.entries(local.platforms)) {
    const missing = fileNamesOf(entry).filter((name) => !releaseFiles.includes(name));
    if (missing.length) fail(`${platform}: missing ${missing.join(", ")} — collect again`);
    const hashed = (entry.url_archive ?? entry.url_installer).split("/").pop();
    if (sha256Of(join(RELEASE_DIR, hashed)) !== (entry.sha256_archive ?? entry.sha256_installer)) fail(`${platform}: ${hashed} changed — collect again`);
  }
}

const releaseFiles = readdirSync(RELEASE_DIR).filter((name) => name.startsWith("Folio-Note-") && statSync(join(RELEASE_DIR, name)).isFile());
const problems = versionProblems(version, readVersions(), releaseFiles);
if (problems.length) fail(`versions disagree: ${problems.join("; ")}`);
if (!Object.keys(local.platforms ?? {}).length) fail("release/latest.json lists no platform");
checkPlatformFiles(releaseFiles);

const manifest = mergeManifest(readPublicJson(base, rootKey("latest.json")), local);
const versionManifest = mergeManifest(readPublicJson(base, versionedKey(version, "release.json")), local);
const steps = [
  ...releaseFiles.map((name) => ({ key: versionedKey(version, name), path: join(RELEASE_DIR, name), name })),
  { key: versionedKey(version, "release.json"), json: versionManifest, name: "release.json" },
  ...INSTALL_SCRIPTS.map((name) => ({ key: rootKey(name), path: join(ROOT, "scripts/release", name), name })),
  { key: rootKey("release.json"), json: manifest, name: "release.json" },
  { key: rootKey("latest.json"), json: manifest, name: "latest.json" },
];

for (const step of steps) {
  if (dryRun) {
    console.log(`would upload ${step.key}`, step.json ? JSON.stringify(step.json, null, 2) : "");
    continue;
  }
  const path = step.path ?? join(RELEASE_DIR, `.upload-${step.name}`);
  if (step.json) writeFileSync(path, `${JSON.stringify(step.json, null, 2)}\n`);
  uploadFile(step.key, path, step.name);
  console.log(`✔ ${step.key}`);
}
if (!dryRun) console.log(`✔ live: ${publicUrl(base, rootKey("latest.json"))}`);
