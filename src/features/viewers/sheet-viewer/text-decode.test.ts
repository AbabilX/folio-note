import { describe, expect, test } from "bun:test";
import { decodeText, isTextSheet, readWorkbook } from "./text-decode";

const encoder = new TextEncoder();

function toBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

describe("decodeText", () => {
  test("reads UTF-8 Bangla", () => {
    expect(decodeText(toBuffer(encoder.encode("নাম,বয়স")))).toBe("নাম,বয়স");
  });

  test("strips the UTF-8 BOM", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...encoder.encode("নাম")]);
    expect(decodeText(toBuffer(bytes))).toBe("নাম");
  });

  test("reads UTF-16 little endian with BOM", () => {
    const bytes = new Uint8Array([0xff, 0xfe, 0x6e, 0x00, 0x61, 0x00]);
    expect(decodeText(toBuffer(bytes))).toBe("na");
  });

  test("falls back to Windows-1252 when the bytes are not UTF-8", () => {
    expect(decodeText(toBuffer(new Uint8Array([0x63, 0x61, 0x66, 0xe9])))).toBe("café");
  });
});

describe("isTextSheet", () => {
  test("csv, tsv and txt are text sheets", () => {
    expect(isTextSheet("data.CSV")).toBe(true);
    expect(isTextSheet("data.tsv")).toBe(true);
    expect(isTextSheet("data.xlsx")).toBe(false);
  });
});

describe("readWorkbook", () => {
  test("shows a Bangla CSV without mojibake", () => {
    const csv = "নাম,শহর\nরহিম,ঢাকা\nকরিম,চট্টগ্রাম\n";
    const workbook = readWorkbook(toBuffer(encoder.encode(csv)), "people.csv", 100);
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    expect(sheet.A1.v).toBe("নাম");
    expect(sheet.B3.v).toBe("চট্টগ্রাম");
  });

  test("shows a Bangla CSV that starts with a BOM", () => {
    const bytes = new Uint8Array([0xef, 0xbb, 0xbf, ...encoder.encode("নাম,শহর\nরহিম,ঢাকা\n")]);
    const workbook = readWorkbook(toBuffer(bytes), "people.csv", 100);
    expect(workbook.Sheets[workbook.SheetNames[0]].A1.v).toBe("নাম");
  });
});
