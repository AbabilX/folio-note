import { describe, expect, test } from "bun:test";
import { bunBinaryName, hostTripleFor, resolveBunSource } from "./build-claude-bundle.mjs";

describe("hostTripleFor", () => {
  test("maps supported desktop hosts to Rust target triples", () => {
    expect(hostTripleFor("darwin", "arm64")).toBe("aarch64-apple-darwin");
    expect(hostTripleFor("darwin", "x64")).toBe("x86_64-apple-darwin");
    expect(hostTripleFor("win32", "x64")).toBe("x86_64-pc-windows-msvc");
    expect(hostTripleFor("linux", "x64")).toBe("x86_64-unknown-linux-gnu");
    expect(hostTripleFor("freebsd", "arm")).toBeNull();
  });
});

describe("bunBinaryName", () => {
  test("uses .exe only for Windows targets", () => {
    expect(bunBinaryName("aarch64-apple-darwin")).toBe("bun");
    expect(bunBinaryName("x86_64-pc-windows-msvc")).toBe("bun.exe");
  });
});

describe("resolveBunSource", () => {
  test("uses the running Bun binary when host matches target", () => {
    const path = resolveBunSource({
      triple: "aarch64-apple-darwin",
      host: "aarch64-apple-darwin",
      execPath: "/Users/me/.bun/bin/bun",
      overridePath: "",
    });
    expect(path).toBe("/Users/me/.bun/bin/bun");
  });

  test("prefers an explicit override path even for cross-arch targets", () => {
    const path = resolveBunSource({
      triple: "x86_64-apple-darwin",
      host: "aarch64-apple-darwin",
      execPath: "/Users/me/.bun/bin/bun",
      overridePath: "/tmp/bun-x64/bun",
    });
    expect(path).toBe("/tmp/bun-x64/bun");
  });

  test("refuses to copy a mismatched architecture binary", () => {
    expect(() =>
      resolveBunSource({
        triple: "x86_64-apple-darwin",
        host: "aarch64-apple-darwin",
        execPath: "/Users/me/.bun/bin/bun",
        overridePath: "",
      }),
    ).toThrow(/FOLIO_BUNDLE_BUN_PATH/);
  });
});
