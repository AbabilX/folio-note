import { PREFIX } from "./r2-layout.mjs";
import { fail, packageVersion } from "./paths.mjs";
import { deleteObject, listKeys } from "./r2-client.mjs";

const keep = packageVersion();
const shouldDelete = process.argv.includes("--delete");
const keepFolder = `${PREFIX}/v${keep}/`;
const versionFolder = new RegExp(`^${PREFIX}/v[0-9][^/]*/`);

const keys = listKeys(`${PREFIX}/`);
const oldKeys = keys.filter((key) => versionFolder.test(key) && !key.startsWith(keepFolder));
console.log(`all ${PREFIX}/ keys (${keys.length}):`);
for (const key of keys) console.log("  ", key, oldKeys.includes(key) ? "<- old" : "");

if (!shouldDelete) {
  console.log(`dry run: would delete ${oldKeys.length} (add -- --delete to remove them)`);
  process.exit(0);
}
if (!keys.some((key) => key.startsWith(keepFolder))) fail(`refusing: v${keep} is not on R2 yet`);
for (const key of oldKeys) {
  const result = deleteObject(key);
  console.log(result.ok ? "deleted" : "FAILED", key, result.ok ? "" : result.detail);
}
