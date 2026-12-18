import { join } from "node:path";
import { rootKey, versionedKey } from "./r2-layout.mjs";

const INSTALL_SCRIPTS = ["install.sh", "install.ps1"];

export function buildUploadPlan({ version, releaseFiles, releaseDir, scriptsDir, manifest, versionManifest }) {
  return [
    ...releaseFiles.map((name) => ({ key: versionedKey(version, name), path: join(releaseDir, name), name })),
    { key: versionedKey(version, "release.json"), json: versionManifest, name: "release.json" },
    ...INSTALL_SCRIPTS.map((name) => ({ key: rootKey(name), path: join(scriptsDir, name), name })),
    { key: rootKey("release.json"), json: manifest, name: "release.json" },
    { key: rootKey("latest.json"), json: manifest, name: "latest.json" },
  ];
}
