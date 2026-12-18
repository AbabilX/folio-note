import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { buildManifest, mergeManifest } from "./manifest.mjs";
import { MANIFEST_PATH, RELEASE_DIR } from "./paths.mjs";

export function prepareReleaseFolder(version) {
  mkdirSync(RELEASE_DIR, { recursive: true });
  for (const name of readdirSync(RELEASE_DIR)) {
    if (name.startsWith("Folio-Note-") && !name.startsWith(`Folio-Note-${version}-`)) rmSync(join(RELEASE_DIR, name));
  }
}

export function readLocalManifest() {
  return existsSync(MANIFEST_PATH) ? JSON.parse(readFileSync(MANIFEST_PATH, "utf8")) : null;
}

export function addPlatforms(version, platforms) {
  const prior = readLocalManifest();
  const keptPrior = prior?.version === version ? prior : null;
  const next = buildManifest({
    version,
    notes: process.env.RELEASE_NOTES ?? keptPrior?.notes ?? "",
    pubDate: new Date().toISOString(),
    platforms,
  });
  const manifest = mergeManifest(keptPrior, next);
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);
  return manifest;
}
