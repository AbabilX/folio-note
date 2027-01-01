import { fileUrl } from "../../../lib/api-notes";
import { loadAttachment } from "../../../lib/attachment-cache";
import type { PageCover } from "../../editor/page-cover/model/cover";
import "../../editor/page-cover/gradients.css";
import "../../editor/text-color/text-colors.css";

/** The cover of a page that is not open on screen. A lost picture is left out. */
export async function coverForPaper(cover: PageCover | undefined): Promise<HTMLElement | null> {
  if (!cover) return null;
  if (cover.kind === "gradient") {
    const art = document.createElement("span");
    art.className = "page-cover-art";
    art.dataset.gradient = cover.name;
    return art;
  }
  try {
    const picture = document.createElement("img");
    picture.className = "page-cover-art";
    picture.alt = "";
    picture.src = fileUrl(await loadAttachment(cover.id));
    picture.style.objectPosition = `50% ${cover.y}%`;
    await picture.decode();
    return picture;
  } catch {
    return null;
  }
}
