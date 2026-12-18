import { describe, expect, test } from "bun:test";
import { buildUploadPlan } from "./upload-plan.mjs";

const files = ["Folio-Note-0.0.1-beta-darwin-aarch64.dmg", "Folio-Note-0.0.1-beta-darwin-aarch64.app.zip", "Folio-Note-0.0.1-beta-windows-x86_64-setup.exe"];
const plan = buildUploadPlan({ version: "0.0.1-beta", releaseFiles: files, releaseDir: "/r", scriptsDir: "/s", manifest: { v: 1 }, versionManifest: { v: 2 } });
const keys = plan.map((step) => step.key);

describe("upload plan", () => {
  test("version files go first, then the folder release.json", () => {
    expect(keys.slice(0, 3)).toEqual(files.map((name) => `folio-note/v0.0.1-beta/${name}`));
    expect(keys[3]).toBe("folio-note/v0.0.1-beta/release.json");
    expect(plan[3].json).toEqual({ v: 2 });
  });

  test("root files come last and latest.json is the very last", () => {
    expect(keys.slice(4)).toEqual(["folio-note/install.sh", "folio-note/install.ps1", "folio-note/release.json", "folio-note/latest.json"]);
    expect(plan.at(-1)?.json).toEqual({ v: 1 });
  });

  test("local files are read from the release folder and the scripts folder", () => {
    expect(plan[0].path).toBe("/r/Folio-Note-0.0.1-beta-darwin-aarch64.dmg");
    expect(plan[4].path).toBe("/s/install.sh");
  });
});
