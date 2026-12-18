import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "./paths.mjs";

function readEnvFile(path) {
  if (!existsSync(path)) return {};
  const values = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match) values[match[1]] = match[2].replace(/^["']|["']$/g, "");
  }
  return values;
}

const fileValues = readEnvFile(process.env.FOLIO_RELEASE_ENV_FILE || join(ROOT, ".env.release"));

export function envValue(name) {
  return process.env[name] || fileValues[name] || "";
}

export function requireEnv(name) {
  const value = envValue(name);
  if (!value) throw new Error(`${name} missing (set it in the environment or .env.release)`);
  return value;
}
