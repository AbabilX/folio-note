import { MAX_IMAGE_BYTES, MAX_PDF_BYTES, mediaTypeOf, type PromptAttachment } from "./attachments";
import { bytesToBase64 } from "./base64";

const MAX_LONG_SIDE = 2000;
const THUMBNAIL_SIDE = 160;
const MAX_IMAGE_TO_SHRINK = 40 * 1024 * 1024;

function scaled(width: number, height: number, longest: number) {
  const ratio = Math.min(1, longest / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * ratio)), height: Math.max(1, Math.round(height * ratio)) };
}

function draw(picture: ImageBitmap, longest: number): HTMLCanvasElement {
  const size = scaled(picture.width, picture.height, longest);
  const canvas = document.createElement("canvas");
  canvas.width = size.width;
  canvas.height = size.height;
  canvas.getContext("2d")?.drawImage(picture, 0, 0, size.width, size.height);
  return canvas;
}

function canvasBytes(canvas: HTMLCanvasElement, type: string): Promise<Uint8Array> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? blob.arrayBuffer().then((buffer) => resolve(new Uint8Array(buffer)), reject) : reject(new Error("Could not shrink the image."))),
      type,
      0.9,
    );
  });
}

async function shrink(picture: ImageBitmap, mediaType: string): Promise<Uint8Array> {
  const canvas = draw(picture, MAX_LONG_SIDE);
  const first = await canvasBytes(canvas, mediaType === "image/png" ? "image/png" : "image/jpeg");
  return first.length <= MAX_IMAGE_BYTES ? first : canvasBytes(canvas, "image/jpeg");
}

function needsShrink(picture: ImageBitmap, mediaType: string, size: number): boolean {
  if (mediaType === "image/gif") return false;
  return Math.max(picture.width, picture.height) > MAX_LONG_SIDE || size > MAX_IMAGE_BYTES;
}

async function readImage(file: File, original: Uint8Array, mediaType: string): Promise<PromptAttachment> {
  const picture = await createImageBitmap(file).catch(() => {
    throw new Error(`${file.name} could not be opened as an image.`);
  });
  try {
    const bytes = needsShrink(picture, mediaType, file.size) ? await shrink(picture, mediaType) : original;
    const finalType = mediaTypeOf(bytes.subarray(0, 16));
    if (!finalType) throw new Error(`${file.name} could not be read.`);
    const thumbnail = draw(picture, THUMBNAIL_SIDE).toDataURL("image/jpeg", 0.7);
    const name = file.name || "Screenshot.png";
    return { id: crypto.randomUUID(), kind: "image", name, media_type: finalType, data: bytesToBase64(bytes), size: bytes.length, thumbnail };
  } finally {
    picture.close();
  }
}

export async function readAttachment(file: File): Promise<PromptAttachment> {
  const head = new Uint8Array(await file.slice(0, 16).arrayBuffer());
  const mediaType = mediaTypeOf(head);
  if (!mediaType) throw new Error(`${file.name || "That file"} is not a PNG, JPEG, GIF, WebP or PDF file.`);
  if (mediaType === "application/pdf" && file.size > MAX_PDF_BYTES) throw new Error(`${file.name} is larger than 20 MB.`);
  if (mediaType !== "application/pdf" && file.size > MAX_IMAGE_TO_SHRINK) throw new Error(`${file.name} is larger than 5 MB.`);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (mediaType !== "application/pdf") return readImage(file, bytes, mediaType);
  return { id: crypto.randomUUID(), kind: "pdf", name: file.name || "Document.pdf", media_type: mediaType, data: bytesToBase64(bytes), size: bytes.length };
}
