import { ICON_IMAGE_ACCEPT } from "../model/image-file";

export function pickImageFile(): Promise<File | null> {
  const input = document.createElement("input");
  input.type = "file";
  input.accept = ICON_IMAGE_ACCEPT;
  return new Promise((resolve) => {
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.addEventListener("cancel", () => resolve(null));
    input.click();
  });
}
