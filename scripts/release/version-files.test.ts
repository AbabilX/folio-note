import { describe, expect, test } from "bun:test";
import { isValidVersion, setCargoVersion, setJsonVersion } from "./version-files.mjs";

describe("version files", () => {
  test("accepts x.y.z and a pre-release", () => {
    expect(isValidVersion("1.2.3")).toBe(true);
    expect(isValidVersion("0.0.1-beta")).toBe(true);
    expect(isValidVersion("1.2")).toBe(false);
    expect(isValidVersion("v1.2.3")).toBe(false);
  });

  test("changes only the package version in Cargo.toml", () => {
    const cargo = '[package]\nname = "folio-note"\nversion = "0.1.0"\n\n[dependencies]\nserde = { version = "1" }\n';
    expect(setCargoVersion(cargo, "0.2.0")).toBe(cargo.replace('version = "0.1.0"', 'version = "0.2.0"'));
  });

  test("changes the version key in JSON and keeps the rest", () => {
    const next = JSON.parse(setJsonVersion('{\n  "name": "x",\n  "version": "0.1.0"\n}\n', "0.2.0"));
    expect(next).toEqual({ name: "x", version: "0.2.0" });
  });
});
