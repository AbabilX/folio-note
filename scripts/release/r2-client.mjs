import { spawnSync } from "node:child_process";
import { envValue, requireEnv } from "./env.mjs";
import { cacheControlFor, contentTypeFor, publicUrl } from "./r2-layout.mjs";

function endpoint() {
  let address = envValue("R2_ENDPOINT") || (envValue("R2_ACCOUNT_ID") && `${envValue("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`);
  if (!address) throw new Error("R2_ENDPOINT or R2_ACCOUNT_ID missing");
  if (!/^https:\/\//.test(address)) address = `https://${address.replace(/^http:\/\//, "")}`;
  return address.replace(/\/+$/, "");
}

function credentialsConfig() {
  const quote = (text) => text.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  return `user = "${quote(requireEnv("R2_ACCESS_KEY_ID"))}:${quote(requireEnv("R2_SECRET_ACCESS_KEY"))}"\n`;
}

function curl(args, input) {
  const result = spawnSync("curl", ["--silent", "--show-error", "--fail-with-body", ...args], { input, maxBuffer: 64 << 20 });
  return { ok: result.status === 0, body: result.stdout?.toString() ?? "", error: result.stderr?.toString() ?? "" };
}

function signedCurl(args) {
  return curl(["-K", "-", "--aws-sigv4", "aws:amz:auto:s3", ...args], credentialsConfig());
}

function objectUrl(key) {
  return `${endpoint()}/${requireEnv("R2_BUCKET_NAME")}/${key.split("/").map(encodeURIComponent).join("/")}`;
}

export function uploadFile(key, filePath, name) {
  const headers = ["-H", `Content-Type: ${contentTypeFor(name)}`, "-H", `Cache-Control: ${cacheControlFor(key)}`];
  const result = signedCurl([...headers, "-T", filePath, objectUrl(key)]);
  if (!result.ok) throw new Error(`upload ${key} failed: ${result.error || result.body.slice(0, 300)}`);
}

export function deleteObject(key) {
  const result = signedCurl(["-X", "DELETE", objectUrl(key)]);
  return { ok: result.ok, detail: result.error || result.body.slice(0, 200) };
}

export function listKeys(prefix) {
  const keys = [];
  let token = "";
  for (;;) {
    const query = `list-type=2&prefix=${encodeURIComponent(prefix)}${token ? `&continuation-token=${encodeURIComponent(token)}` : ""}`;
    const result = signedCurl([`${endpoint()}/${requireEnv("R2_BUCKET_NAME")}?${query}`]);
    if (!result.ok) throw new Error(`list failed: ${result.error || result.body.slice(0, 300)}`);
    for (const match of result.body.matchAll(/<Key>([^<]+)<\/Key>/g)) keys.push(match[1]);
    const next = result.body.match(/<NextContinuationToken>([^<]+)</);
    if (!next) return keys;
    token = next[1];
  }
}

export function readPublicJson(base, key) {
  const result = curl(["-H", "Cache-Control: no-cache", `${publicUrl(base, key)}?t=${Date.now()}`]);
  if (!result.ok) return null;
  try {
    return JSON.parse(result.body);
  } catch {
    return null;
  }
}
