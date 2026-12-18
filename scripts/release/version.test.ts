import { describe, expect, test } from "bun:test";
import { compareVersions, isValidVersion } from "./version.mjs";

describe("version", () => {
  test("accepts x.y.z with an optional pre-release", () => {
    for (const good of ["0.0.1", "1.2.3", "0.0.1-beta", "0.0.1-beta.2", "1.0.0-rc.1"]) expect(isValidVersion(good)).toBe(true);
  });

  test("refuses everything else", () => {
    for (const bad of ["1.2", "v1.2.3", "1.2.3-", "1.2.3-a..b", "1.2.3+build", "1.2.3-a b", "1.2.3/../x", "", "1.2.3-.a"]) expect(isValidVersion(bad)).toBe(false);
  });

  test("compares by number", () => {
    expect(compareVersions("0.10.0", "0.9.9")).toBeGreaterThan(0);
    expect(compareVersions("1.0.0", "1.0.0")).toBe(0);
    expect(compareVersions("1.0.0", "1.0.1")).toBeLessThan(0);
  });

  test("a pre-release is older than its release", () => {
    expect(compareVersions("0.0.1-beta", "0.0.1")).toBeLessThan(0);
    expect(compareVersions("0.0.1", "0.0.1-beta")).toBeGreaterThan(0);
    expect(compareVersions("0.0.1-beta", "0.0.1-beta")).toBe(0);
  });

  test("pre-release parts compare one by one", () => {
    expect(compareVersions("0.0.1-beta.2", "0.0.1-beta.10")).toBeLessThan(0);
    expect(compareVersions("0.0.1-beta.2", "0.0.1-beta.1")).toBeGreaterThan(0);
    expect(compareVersions("0.0.1-alpha", "0.0.1-beta")).toBeLessThan(0);
    expect(compareVersions("0.0.1-beta", "0.0.1-beta.1")).toBeLessThan(0);
    expect(compareVersions("0.0.1-1", "0.0.1-beta")).toBeLessThan(0);
  });
});
