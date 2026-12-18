import { describe, expect, test } from "bun:test";
import { PREFIX, cacheControlFor, compareVersions, contentTypeFor, publicUrl, rootKey, versionedKey } from "./r2-layout.mjs";

describe("r2 layout", () => {
  test("keeps every release file under folio-note/v<version>/", () => {
    expect(PREFIX).toBe("folio-note");
    expect(versionedKey("0.2.0", "Folio-Note-0.2.0-darwin-aarch64.dmg")).toBe("folio-note/v0.2.0/Folio-Note-0.2.0-darwin-aarch64.dmg");
  });

  test("refuses bad versions and file names", () => {
    expect(() => versionedKey("1.0", "a.dmg")).toThrow();
    expect(() => versionedKey("1.0.0", "../x")).toThrow();
    expect(() => versionedKey("1.0.0", "a b.dmg")).toThrow();
    expect(() => rootKey("../latest.json")).toThrow();
  });

  test("root files sit straight under the prefix", () => {
    expect(rootKey("latest.json")).toBe("folio-note/latest.json");
    expect(rootKey("install.sh")).toBe("folio-note/install.sh");
  });

  test("public urls must be https", () => {
    expect(publicUrl("https://assets.example.com/", "folio-note/latest.json")).toBe("https://assets.example.com/folio-note/latest.json");
    expect(() => publicUrl("http://assets.example.com", "x")).toThrow();
  });

  test("version folders are cached forever, root files never", () => {
    expect(cacheControlFor("folio-note/v1.0.0/a.dmg")).toContain("immutable");
    expect(cacheControlFor("folio-note/latest.json")).toBe("no-cache, max-age=0");
    expect(cacheControlFor("folio-note/install.sh")).toBe("no-cache, max-age=0");
    expect(cacheControlFor("folio-note/v1.0.0/release.json")).toBe("no-cache, max-age=0");
  });

  test("content types", () => {
    expect(contentTypeFor("latest.json")).toBe("application/json");
    expect(contentTypeFor("a.dmg")).toBe("application/x-apple-diskimage");
    expect(contentTypeFor("a.app.zip")).toBe("application/zip");
    expect(contentTypeFor("a-setup.exe")).toBe("application/vnd.microsoft.portable-executable");
    expect(contentTypeFor("install.sh")).toBe("text/plain; charset=utf-8");
    expect(contentTypeFor("install.ps1")).toBe("text/plain; charset=utf-8");
  });

  test("compares versions by number", () => {
    expect(compareVersions("0.10.0", "0.9.9")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
    expect(compareVersions("1.0.0", "1.0.1")).toBeLessThan(0);
  });
});
