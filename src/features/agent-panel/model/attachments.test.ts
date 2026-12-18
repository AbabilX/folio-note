import { describe, expect, test } from "bun:test";
import {
  addProblem,
  attachmentSummary,
  formatSize,
  isLargePaste,
  lineCount,
  mediaTypeOf,
  pastedText,
  sendProblem,
  toWire,
  type PromptAttachment,
} from "./attachments";

const bytes = (...values: number[]) => new Uint8Array([...values, 0, 0, 0, 0, 0, 0, 0, 0]);
const text = (value: string) => new TextEncoder().encode(value);

function image(size = 1000): PromptAttachment {
  return { id: crypto.randomUUID(), kind: "image", name: "shot.png", media_type: "image/png", data: "iVBOR", size };
}

function pdf(size = 1000): PromptAttachment {
  return { id: crypto.randomUUID(), kind: "pdf", name: "paper.pdf", media_type: "application/pdf", data: "JVBER", size };
}

describe("mediaTypeOf reads magic bytes, not the file name", () => {
  test("known formats", () => {
    expect(mediaTypeOf(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe("image/png");
    expect(mediaTypeOf(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
    expect(mediaTypeOf(text("GIF89a......"))).toBe("image/gif");
    expect(mediaTypeOf(text("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
    expect(mediaTypeOf(text("%PDF-1.7\n"))).toBe("application/pdf");
  });

  test("anything else is refused", () => {
    expect(mediaTypeOf(text("<svg xmlns=..."))).toBeNull();
    expect(mediaTypeOf(text("RIFF\0\0\0\0WAVEfmt "))).toBeNull();
    expect(mediaTypeOf(new Uint8Array())).toBeNull();
  });
});

describe("limits", () => {
  test("at most ten per message", () => {
    const ten = Array.from({ length: 10 }, () => image());
    expect(addProblem(ten, image())).toContain("10");
    expect(addProblem(ten.slice(1), image())).toBeNull();
  });

  test("images up to 5 MB, PDFs up to 20 MB, 24 MB together", () => {
    expect(addProblem([], image(5 * 1024 * 1024 + 1))).toContain("5 MB");
    expect(addProblem([], pdf(20 * 1024 * 1024 + 1))).toContain("20 MB");
    expect(addProblem([pdf(15 * 1024 * 1024)], pdf(10 * 1024 * 1024))).toContain("24 MB");
    expect(addProblem([], pdf(20 * 1024 * 1024))).toBeNull();
    expect(addProblem([], pastedText("x".repeat(200_001)))).toContain("too long");
  });
});

describe("pastes", () => {
  test("long pastes become a chip, short ones stay inline", () => {
    expect(isLargePaste("one line")).toBe(false);
    expect(isLargePaste(Array.from({ length: 31 }, (_, at) => `line ${at}`).join("\n"))).toBe(true);
    expect(isLargePaste("x".repeat(2001))).toBe(true);
  });

  test("a pasted chip counts its lines", () => {
    const chip = pastedText("a\nb\nc\n");
    expect(chip).toMatchObject({ kind: "text", name: "Pasted text", media_type: "text/plain", data: "a\nb\nc\n" });
    expect(chip.lines).toBe(3);
    expect(lineCount("")).toBe(0);
  });
});

describe("sending", () => {
  test("the agent must support what is attached", () => {
    expect(sendProblem([image()], { images: false, pdfs: true })).toContain("images");
    expect(sendProblem([pdf()], { images: true, pdfs: false })).toContain("PDF");
    expect(sendProblem([pastedText("x")], undefined)).toBeNull();
    expect(sendProblem([image(), pdf()], { images: true, pdfs: true })).toBeNull();
  });

  test("the wire form carries only kind, name, type and data", () => {
    const [wire] = toWire([image()]);
    expect(Object.keys(wire).sort()).toEqual(["data", "kind", "media_type", "name"]);
  });

  test("the saved summary keeps no file bytes", () => {
    const summary = attachmentSummary({ ...pastedText("x".repeat(900)) });
    expect(summary).not.toHaveProperty("data");
    expect(summary.preview?.length).toBe(500);
    expect(attachmentSummary({ ...image(), thumbnail: "data:image/jpeg;base64,xx" }).thumbnail).toContain("data:image/jpeg");
  });

  test("sizes read like a person would say them", () => {
    expect(formatSize(900)).toBe("900 B");
    expect(formatSize(2048)).toBe("2 KB");
    expect(formatSize(5.5 * 1024 * 1024)).toBe("5.5 MB");
  });
});
