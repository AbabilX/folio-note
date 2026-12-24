import { describe, expect, test } from "bun:test";
import config from "../../../../src-tauri/tauri.conf.json";

describe("content security policy for media", () => {
  const directives = config.app.security.csp.split("; ");

  test("media comes only from the app and the asset protocol", () => {
    expect(directives).toContain("media-src 'self' asset: http://asset.localhost");
  });

  test("scripts and connections are not opened further", () => {
    expect(directives).toContain("default-src 'self'");
    expect(directives).toContain("script-src 'self' 'wasm-unsafe-eval'");
    expect(directives).toContain("connect-src ipc: http://ipc.localhost asset: http://asset.localhost");
  });
});
