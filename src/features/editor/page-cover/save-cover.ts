import { notes } from "../../../lib/api-notes";
import { rememberAttachment } from "../../../lib/attachment-cache";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { pickImageFile } from "../../node-icon";
import { parseLayout, serializeLayout } from "../../page-menu/model/page-layout";
import { isSafeImage } from "../../viewers/image-viewer/safe-image";
import { MIDDLE, type PageCover } from "./model/cover";

function showLayout(pageId: number, layout: string) {
  const { nodes, replace } = useTreeStore.getState();
  const node = nodes.find((item) => item.id === pageId);
  if (node) replace({ ...node, layout });
}

export async function saveCover(pageId: number, cover: PageCover | undefined, store = notes.setLayout) {
  const node = useTreeStore.getState().nodes.find((item) => item.id === pageId);
  if (!node) return;
  const layout = serializeLayout({ ...parseLayout(node.layout), cover });
  showLayout(pageId, layout);
  try {
    useTreeStore.getState().replace(await store(pageId, layout));
  } catch (error) {
    showLayout(pageId, node.layout);
    useToastStore.getState().show(String(error));
  }
}

export async function uploadCover(pageId: number, file: File, upload = notes.saveAttachment, store = notes.setLayout) {
  const toast = useToastStore.getState();
  toast.showWorking(`Uploading ${file.name}…`);
  try {
    const attachment = await upload(file);
    if (attachment.kind !== "image" || !isSafeImage(attachment)) return toast.show("A cover must be a picture");
    rememberAttachment(attachment);
    toast.hide();
    await saveCover(pageId, { kind: "image", id: attachment.id, y: MIDDLE }, store);
  } catch {
    toast.show(`Could not add ${file.name}`);
  }
}

export async function pickAndUploadCover(pageId: number) {
  const file = await pickImageFile();
  if (file) await uploadCover(pageId, file);
}
