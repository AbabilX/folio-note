import { spawnSync } from "node:child_process";
import { copyFileSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { envValue } from "./env.mjs";
import { stableName, windowsEntry } from "./manifest.mjs";
import { DEFAULT_PUBLIC_BASE } from "./r2-layout.mjs";
import { RELEASE_DIR, fail, packageVersion, sha256Of, sizeOf } from "./paths.mjs";
import { addPlatforms, prepareReleaseFolder } from "./release-folder.mjs";

function gh(args) {
  const result = spawnSync("gh", args, { encoding: "utf8" });
  if (result.status !== 0) fail(`gh ${args.join(" ")} failed: ${result.stderr.trim()}`);
  return result.stdout;
}

function newestRunWithArtifact(artifactName) {
  const listing = JSON.parse(gh(["api", `repos/{owner}/{repo}/actions/artifacts?name=${artifactName}&per_page=20`]));
  const usable = listing.artifacts.filter((artifact) => !artifact.expired);
  usable.sort((left, right) => right.created_at.localeCompare(left.created_at));
  if (!usable[0]) fail(`no ${artifactName} artifact yet — run the "Windows build" workflow for this version`);
  return String(usable[0].workflow_run.id);
}

function findInstaller(folder) {
  for (const entry of readdirSync(folder, { withFileTypes: true, recursive: true })) {
    if (entry.isFile() && entry.name.endsWith("-setup.exe")) return join(entry.parentPath, entry.name);
  }
  return fail(`no -setup.exe in the downloaded artifact`);
}

const version = packageVersion();
const artifactName = `folio-note-windows-${version}`;
const runId = newestRunWithArtifact(artifactName);
const downloadDir = mkdtempSync(join(tmpdir(), "folio-windows-"));
try {
  gh(["run", "download", runId, "--name", artifactName, "--dir", downloadDir]);
  prepareReleaseFolder(version);
  const installer = stableName(version, "windows-x86_64", "-setup.exe");
  const installerPath = join(RELEASE_DIR, installer);
  copyFileSync(findInstaller(downloadDir), installerPath);
  const base = envValue("R2_CUSTOM_URL") || DEFAULT_PUBLIC_BASE;
  const entry = windowsEntry({ base, version, installer, sha256: sha256Of(installerPath), size: sizeOf(installerPath) });
  addPlatforms(version, { "windows-x86_64": entry });
  console.log(`✔ windows-x86_64 from run ${runId}: release/${installer}`);
} finally {
  rmSync(downloadDir, { recursive: true, force: true });
}
