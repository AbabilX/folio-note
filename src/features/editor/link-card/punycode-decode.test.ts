import { describe, expect, test } from "bun:test";
import { decodeHostname } from "./punycode-decode";

describe("decodeHostname", () => {
  test("leaves a plain hostname alone", () => {
    expect(decodeHostname("example.com")).toBe("example.com");
  });

  test("decodes punycode labels", () => {
    expect(decodeHostname("xn--mnchen-3ya.de")).toBe("münchen.de");
    expect(decodeHostname("xn--54b7fta0cc.com")).toBe("বাংলা.com");
    expect(decodeHostname("www.xn--fsqu00a.xn--0zwm56d")).toBe("www.例子.测试");
  });

  test("keeps a broken punycode label as it was", () => {
    expect(decodeHostname("xn--!!!.com")).toBe("xn--!!!.com");
  });
});
