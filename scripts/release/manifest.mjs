import { publicUrl, versionedKey } from "./r2-layout.mjs";
import { compareVersions } from "./version.mjs";

const SHA256_PATTERN = /^[0-9a-f]{64}$/;

export function stableName(version, target, suffix) {
  return `Folio-Note-${version}-${target}${suffix}`;
}

function checkFile(sha256, size) {
  if (!SHA256_PATTERN.test(sha256)) throw new Error(`bad sha256: ${sha256}`);
  if (!(size > 0)) throw new Error("empty file");
}

function checkEnding(name, endings) {
  if (!endings.some((ending) => name.endsWith(ending))) throw new Error(`${name} must end with ${endings.join(" or ")}`);
}

export function macEntry({ base, version, archive, sha256, dmg, dmgSize }) {
  checkFile(sha256, dmgSize);
  checkEnding(archive, [".zip", ".tar.gz"]);
  checkEnding(dmg, [".dmg"]);
  return {
    url_archive: publicUrl(base, versionedKey(version, archive)),
    sha256_archive: sha256,
    url_dmg: publicUrl(base, versionedKey(version, dmg)),
    size: dmgSize,
  };
}

export function windowsEntry({ base, version, installer, sha256, size }) {
  checkFile(sha256, size);
  checkEnding(installer, [".exe"]);
  return { url_installer: publicUrl(base, versionedKey(version, installer)), sha256_installer: sha256, size };
}

export function buildManifest({ version, notes, pubDate, platforms }) {
  return { version, notes, pub_date: pubDate, platforms };
}

function refuseOlder(prior, next) {
  if (prior?.version && compareVersions(prior.version, next.version) > 0) {
    throw new Error(`R2 already serves ${prior.version}; refusing to publish older ${next.version}`);
  }
}

export function mergeManifest(prior, next) {
  refuseOlder(prior, next);
  const kept = prior?.version === next.version ? prior.platforms : {};
  return { ...next, platforms: { ...kept, ...next.platforms } };
}

export function versionProblems(version, versionsByFile, releaseFiles = []) {
  const problems = Object.entries(versionsByFile)
    .filter(([, found]) => found !== version)
    .map(([file, found]) => `${file} is ${found}`);
  const builtFiles = releaseFiles.filter((name) => name.startsWith("Folio-Note-"));
  const wrongBuilds = builtFiles.filter((name) => !name.startsWith(`Folio-Note-${version}-`));
  return [...problems, ...wrongBuilds.map((name) => `${name} is not ${version}`)];
}
