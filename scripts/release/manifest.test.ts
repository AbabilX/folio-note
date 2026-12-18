import { describe, expect, test } from "bun:test";
import { buildManifest, macEntry, mergeManifest, stableName, versionProblems, windowsEntry } from "./manifest.mjs";

const BASE = "https://assets.example.com";

describe("release manifest", () => {
  test("stable file names carry version and platform", () => {
    expect(stableName("0.2.0", "darwin-aarch64", ".app.zip")).toBe("Folio-Note-0.2.0-darwin-aarch64.app.zip");
    expect(stableName("0.2.0", "windows-x86_64", "-setup.exe")).toBe("Folio-Note-0.2.0-windows-x86_64-setup.exe");
  });

  test("mac entry points at the version folder and sizes the dmg", () => {
    const entry = macEntry({ base: BASE, version: "0.2.0", archive: "a.app.zip", sha256: "ab".repeat(32), dmg: "a.dmg", dmgSize: 10 });
    expect(entry).toEqual({
      url_archive: `${BASE}/folio-note/v0.2.0/a.app.zip`,
      sha256_archive: "ab".repeat(32),
      url_dmg: `${BASE}/folio-note/v0.2.0/a.dmg`,
      size: 10,
    });
  });

  test("windows entry points at the installer", () => {
    const entry = windowsEntry({ base: BASE, version: "0.2.0", installer: "s-setup.exe", sha256: "cd".repeat(32), size: 7 });
    expect(entry).toEqual({ url_installer: `${BASE}/folio-note/v0.2.0/s-setup.exe`, sha256_installer: "cd".repeat(32), size: 7 });
  });

  test("rejects a bad checksum or empty file", () => {
    expect(() => windowsEntry({ base: BASE, version: "0.2.0", installer: "s.exe", sha256: "xyz", size: 7 })).toThrow();
    expect(() => windowsEntry({ base: BASE, version: "0.2.0", installer: "s.exe", sha256: "cd".repeat(32), size: 0 })).toThrow();
  });

  test("builds the manifest and keeps same-version platforms on merge", () => {
    const mac = buildManifest({ version: "0.2.0", notes: "n", pubDate: "d", platforms: { "darwin-aarch64": { size: 1 } } });
    const win = buildManifest({ version: "0.2.0", notes: "n", pubDate: "d", platforms: { "windows-x86_64": { size: 2 } } });
    expect(Object.keys(mergeManifest(mac, win).platforms).sort()).toEqual(["darwin-aarch64", "windows-x86_64"]);
  });

  test("a new version drops old platforms and an older one is refused", () => {
    const old = buildManifest({ version: "0.1.0", notes: "", pubDate: "d", platforms: { "darwin-x86_64": { size: 1 } } });
    const next = buildManifest({ version: "0.2.0", notes: "", pubDate: "d", platforms: { "darwin-aarch64": { size: 1 } } });
    expect(Object.keys(mergeManifest(old, next).platforms)).toEqual(["darwin-aarch64"]);
    expect(() => mergeManifest(next, old)).toThrow();
  });

  test("a release replaces its beta and a beta never replaces its release", () => {
    const beta = buildManifest({ version: "0.0.1-beta", notes: "", pubDate: "d", platforms: { "darwin-aarch64": { size: 1 } } });
    const release = buildManifest({ version: "0.0.1", notes: "", pubDate: "d", platforms: { "darwin-aarch64": { size: 1 } } });
    expect(mergeManifest(beta, release).version).toBe("0.0.1");
    expect(() => mergeManifest(release, beta)).toThrow();
  });

  test("only .zip or .tar.gz archives, .dmg and .exe installers are allowed", () => {
    const sha256 = "ab".repeat(32);
    expect(() => macEntry({ base: BASE, version: "0.2.0", archive: "a.rar", sha256, dmg: "a.dmg", dmgSize: 1 })).toThrow();
    expect(() => macEntry({ base: BASE, version: "0.2.0", archive: "a.tar.gz", sha256, dmg: "a.pkg", dmgSize: 1 })).toThrow();
    expect(() => windowsEntry({ base: BASE, version: "0.2.0", installer: "a.msi", sha256, size: 1 })).toThrow();
  });

  test("version problems lists every file that disagrees", () => {
    expect(versionProblems("0.2.0", { packageJson: "0.2.0", tauriConf: "0.2.0", cargo: "0.2.0", manifest: "0.2.0" })).toEqual([]);
    expect(versionProblems("0.2.0", { packageJson: "0.2.0", tauriConf: "0.1.0", cargo: "0.2.0", manifest: "0.2.0" })).toEqual(["tauriConf is 0.1.0"]);
  });

  test("version problems catches a file built for another version", () => {
    const files = ["Folio-Note-0.2.0-darwin-aarch64.dmg", "Folio-Note-0.1.0-windows-x86_64-setup.exe"];
    expect(versionProblems("0.2.0", { packageJson: "0.2.0" }, files)).toEqual(["Folio-Note-0.1.0-windows-x86_64-setup.exe is not 0.2.0"]);
  });
});
