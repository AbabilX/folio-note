import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { Attachment, NodeKind, Page, Space, TreeNode } from "./types";

export const notes = {
  listSpaces: () => invoke<Space[]>("list_spaces"),
  createSpace: (name: string, icon: string) => invoke<Space>("create_space", { name, icon }),
  updateSpace: (id: number, name: string, icon: string) =>
    invoke<Space>("update_space", { id, name, icon }),
  deleteSpace: (id: number) => invoke<void>("delete_space", { id }),

  listNodes: (spaceId: number) => invoke<TreeNode[]>("list_nodes", { spaceId }),
  createNode: (
    spaceId: number,
    parentId: number | null,
    kind: NodeKind,
    title: string,
    attachmentId: string | null = null,
  ) => invoke<TreeNode>("create_node", { spaceId, parentId, kind, title, attachmentId }),
  renameNode: (id: number, title: string, icon: string) =>
    invoke<TreeNode>("rename_node", { id, title, icon }),
  moveNode: (id: number, parentId: number | null, index: number) =>
    invoke<void>("move_node", { id, parentId, index }),
  deleteNode: (id: number) => invoke<void>("delete_node", { id }),

  getPage: (id: number) => invoke<Page>("get_page", { id }),
  savePage: (id: number, content: string) => invoke<void>("save_page", { id, content }),

  saveAttachment: async (file: File) =>
    invoke<Attachment>("save_attachment", new Uint8Array(await file.arrayBuffer()), {
      headers: {
        "x-file-name": encodeURIComponent(file.name),
        "x-file-type": file.type || "application/octet-stream",
      },
    }),
  getAttachment: (id: string) => invoke<Attachment>("get_attachment", { id }),
};

export function fileUrl(attachment: Attachment): string {
  return convertFileSrc(attachment.path);
}
