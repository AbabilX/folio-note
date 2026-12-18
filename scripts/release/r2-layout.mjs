import { isValidVersion } from "./version.mjs";

export const PREFIX = "folio-note";
export const DEFAULT_PUBLIC_BASE = "https://assetsbox.ababilx.com";

const FILE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

function checkFileName(file) {
  if (!FILE_PATTERN.test(file) || file.includes("..")) throw new Error(`bad file name: ${file}`);
}

export function versionedKey(version, file) {
  if (!isValidVersion(version)) throw new Error(`bad version: ${version}`);
  checkFileName(file);
  return `${PREFIX}/v${version}/${file}`;
}

export function rootKey(file) {
  checkFileName(file);
  return `${PREFIX}/${file}`;
}

export function publicUrl(base, key) {
  const url = new URL(base);
  if (url.protocol !== "https:") throw new Error(`public base must be https: ${base}`);
  return `${url.origin}/${key}`;
}

export function cacheControlFor(key) {
  if (key.startsWith(`${PREFIX}/v`) && !key.endsWith(".json")) return "public, max-age=31536000, immutable";
  return "no-cache, max-age=0";
}

export function contentTypeFor(name) {
  if (name.endsWith(".json")) return "application/json";
  if (name.endsWith(".dmg")) return "application/x-apple-diskimage";
  if (name.endsWith(".zip")) return "application/zip";
  if (name.endsWith(".exe")) return "application/vnd.microsoft.portable-executable";
  if (name.endsWith(".sh") || name.endsWith(".ps1")) return "text/plain; charset=utf-8";
  return "application/octet-stream";
}
