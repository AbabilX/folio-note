import { rememberAttachment } from "../../../lib/attachment-cache";
import { notes } from "../../../lib/api-notes";
import { checkIconImage } from "../model/image-file";
import { imageIconValue } from "../model/parse-icon";
import { shrinkImage } from "./shrink-image";

const EXTENSIONS = { png: "png", jpeg: "jpg", gif: "gif", webp: "webp" } as const;

export async function uploadSmallImage(file: File, baseName: string): Promise<string> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const checked = checkIconImage(bytes);
  if ("error" in checked) throw new Error(checked.error);
  const picture = await shrinkImage(bytes, checked.type);
  const name = `${baseName}.${EXTENSIONS[picture.type]}`;
  const attachment = await notes.saveAttachment(new File([picture.blob], name, { type: picture.blob.type }));
  if (attachment.kind !== "image") throw new Error("This picture could not be saved");
  rememberAttachment(attachment);
  return attachment.id;
}

export async function uploadIconImage(file: File): Promise<string> {
  return imageIconValue(await uploadSmallImage(file, "icon"));
}
