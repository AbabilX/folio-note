import { describe, expect, test } from "bun:test";
import { bytesToBase64 } from "./base64";

describe("bytesToBase64", () => {
  test("matches the standard encoding, including padding and big inputs", () => {
    expect(bytesToBase64(new Uint8Array([0x89, 0x50, 0x4e, 0x47]))).toBe("iVBORw==");
    const big = new Uint8Array(100_000).map((_, at) => at % 251);
    expect(bytesToBase64(big)).toBe(Buffer.from(big).toString("base64"));
    expect(bytesToBase64(new Uint8Array())).toBe("");
  });
});
