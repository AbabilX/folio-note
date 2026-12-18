import { describe, expect, test } from "bun:test";
import { MAX_ICON_BYTES, checkIconImage, imageTypeOf } from "./image-file";

const bytes = (...values: number[]) => new Uint8Array(values);
const ascii = (text: string) => new TextEncoder().encode(text);

describe("imageTypeOf", () => {
  test("reads the type from the first bytes", () => {
    expect(imageTypeOf(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0))).toBe("png");
    expect(imageTypeOf(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("jpeg");
    expect(imageTypeOf(ascii("GIF89a...."))).toBe("gif");
    expect(imageTypeOf(ascii("GIF87a...."))).toBe("gif");
    expect(imageTypeOf(ascii("RIFF\0\0\0\0WEBPVP8 "))).toBe("webp");
  });

  test("refuses svg, other files and short input", () => {
    expect(imageTypeOf(ascii("<svg xmlns='http://www.w3.org/2000/svg'/>"))).toBeNull();
    expect(imageTypeOf(ascii("<?xml version='1.0'?><svg/>"))).toBeNull();
    expect(imageTypeOf(ascii("%PDF-1.7"))).toBeNull();
    expect(imageTypeOf(ascii("RIFF\0\0\0\0WAVEfmt "))).toBeNull();
    expect(imageTypeOf(bytes(0x89, 0x50))).toBeNull();
    expect(imageTypeOf(bytes())).toBeNull();
  });
});

describe("checkIconImage", () => {
  test("accepts a small image", () => {
    expect(checkIconImage(bytes(0xff, 0xd8, 0xff, 0xdb))).toEqual({ type: "jpeg" });
  });

  test("refuses big files and non-images", () => {
    const big = new Uint8Array(MAX_ICON_BYTES + 1);
    big.set([0xff, 0xd8, 0xff]);
    expect(checkIconImage(big)).toEqual({ error: "Pictures must be 2 MB or smaller" });
    expect(checkIconImage(ascii("<svg/>"))).toEqual({ error: "Pick a PNG, JPEG, WebP or GIF picture" });
  });
});
