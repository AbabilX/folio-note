import type { Attachment } from "../../../lib/types";
import { extensionOf } from "../file-info/file-info";

export function isSafeImage(attachment: Attachment): boolean {
  return extensionOf(attachment.name) !== "svg" && !attachment.mime.toLowerCase().includes("svg");
}
