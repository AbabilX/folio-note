import type { IconImageType } from "../model/image-file";

const ICON_SIDE = 256;

export interface IconPicture {
  blob: Blob;
  type: IconImageType;
}

function canvasToPng(canvas: HTMLCanvasElement): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("could not shrink the picture"))), "image/png");
  });
}

export async function shrinkImage(bytes: Uint8Array<ArrayBuffer>, type: IconImageType): Promise<IconPicture> {
  const original = new Blob([bytes], { type: `image/${type}` });
  if (type === "gif") return { blob: original, type };
  const bitmap = await createImageBitmap(original);
  const scale = ICON_SIDE / Math.max(bitmap.width, bitmap.height);
  if (scale >= 1) {
    bitmap.close();
    return { blob: original, type };
  }
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return { blob: await canvasToPng(canvas), type: "png" };
}
