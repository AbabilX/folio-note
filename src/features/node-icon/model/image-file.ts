export type IconImageType = "png" | "jpeg" | "gif" | "webp";

export const MAX_ICON_BYTES = 2 * 1024 * 1024;

export const ICON_IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";

const PNG_START = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const JPEG_START = [0xff, 0xd8, 0xff];

function startsWith(bytes: Uint8Array, expected: number[], offset = 0): boolean {
  if (bytes.length < offset + expected.length) return false;
  return expected.every((value, index) => bytes[offset + index] === value);
}

function textBytes(text: string): number[] {
  return Array.from(text, (letter) => letter.charCodeAt(0));
}

export function imageTypeOf(bytes: Uint8Array): IconImageType | null {
  if (startsWith(bytes, PNG_START)) return "png";
  if (startsWith(bytes, JPEG_START)) return "jpeg";
  if (startsWith(bytes, textBytes("GIF87a")) || startsWith(bytes, textBytes("GIF89a"))) return "gif";
  if (startsWith(bytes, textBytes("RIFF")) && startsWith(bytes, textBytes("WEBP"), 8)) return "webp";
  return null;
}

export function checkIconImage(bytes: Uint8Array): { type: IconImageType } | { error: string } {
  if (bytes.length > MAX_ICON_BYTES) return { error: "Pictures must be 2 MB or smaller" };
  const type = imageTypeOf(bytes);
  if (!type) return { error: "Pick a PNG, JPEG, WebP or GIF picture" };
  return { type };
}
