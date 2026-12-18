import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { Attachment, NodeKind, Page, PageVersion, PageVersionBody, Space, SpaceThemeInput, TreeNode } from "./types";

export const notes = {
  listSpaces: () => invoke<Space[]>("list_spaces"),
  createSpace: (name: string, icon: string) => invoke<Space>("create_space", { name, icon }),
  updateSpace: (id: number, name: string, icon: string) =>
    invoke<Space>("update_space", { id, name, icon }),
  deleteSpace: (id: number) => invoke<void>("delete_space", { id }),
  setSpaceTheme: (id: number, theme: SpaceThemeInput) => invoke<Space>("set_space_theme", { id, theme }),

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
  setFavorite: (id: number, favorite: boolean) => invoke<TreeNode>("set_favorite", { id, favorite }),
  duplicateNode: (id: number) => invoke<TreeNode>("duplicate_node", { id }),
  trashNode: (id: number) => invoke<void>("trash_node", { id }),
  restoreNode: (id: number) => invoke<TreeNode>("restore_node", { id }),
  listTrash: (spaceId: number) => invoke<TreeNode[]>("list_trash", { spaceId }),
  setLocked: (id: number, locked: boolean) => invoke<TreeNode>("set_locked", { id, locked }),
  setLayout: (id: number, layout: string) => invoke<TreeNode>("set_layout", { id, layout }),
  listVersions: (pageId: number) => invoke<PageVersion[]>("list_versions", { pageId }),
  getVersion: (id: number) => invoke<PageVersionBody>("get_version", { id }),
  restoreVersion: (id: number) => invoke<Page>("restore_version", { id }),

  notesVersion: () => invoke<number>("notes_version"),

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
