import { convertFileSrc, invoke } from "@tauri-apps/api/core";
import type { AgentChange, Attachment, DailyNote, Backlinks, FileMap, NodeKind, Page, PageVersion, PageVersionBody, Space, SpaceThemeInput, TextMatch, TreeNode } from "./types";
import type { PageProperties, PropertiesChange, TagCount } from "./types";

export const notes = {
  listSpaces: () => invoke<Space[]>("list_spaces"),
  createSpace: (name: string, icon: string) => invoke<Space>("create_space", { name, icon }),
  updateSpace: (id: number, name: string, icon: string) =>
    invoke<Space>("update_space", { id, name, icon }),
  moveSpace: (id: number, index: number) => invoke<void>("move_space", { id, index }),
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
  moveNode: (id: number, parentId: number | null, index: number, spaceId?: number) =>
    invoke<void>("move_node", spaceId === undefined ? { id, parentId, index } : { id, parentId, index, spaceId }),
  listAgentChanges: (nodeId: number) => invoke<AgentChange[]>("list_agent_changes", { nodeId }),
  restoreFileAttachment: (id: number, attachmentId: string) =>
    invoke<TreeNode>("restore_file_attachment", { id, attachmentId }),
  deleteNode: (id: number) => invoke<void>("delete_node", { id }),
  setFavorite: (id: number, favorite: boolean) => invoke<TreeNode>("set_favorite", { id, favorite }),
  duplicateNode: (id: number) => invoke<TreeNode>("duplicate_node", { id }),
  listEssentials: () => invoke<TreeNode[]>("list_essentials"),
  pinEssential: (nodeId: number) => invoke<TreeNode[]>("pin_essential", { nodeId }),
  unpinEssential: (nodeId: number) => invoke<TreeNode[]>("unpin_essential", { nodeId }),
  moveEssential: (nodeId: number, index: number) => invoke<TreeNode[]>("move_essential", { nodeId, index }),
  listTemplates: () => invoke<TreeNode[]>("list_templates"),
  setTemplate: (id: number, on: boolean) => invoke<TreeNode[]>("set_template", { id, on }),
  addStarterTemplates: (spaceId: number) => invoke<TreeNode[]>("add_starter_templates", { spaceId }),
  createFromTemplate: (templateId: number, spaceId: number, parentId: number | null, title: string | null, date: string, time: string) =>
    invoke<TreeNode>("create_from_template", { templateId, spaceId, parentId, title, date, time }),
  openDailyNote: (spaceId: number, date: string, time: string) => invoke<DailyNote>("open_daily_note", { spaceId, date, time }),
  trashNode: (id: number) => invoke<void>("trash_node", { id }),
  restoreNode: (id: number) => invoke<TreeNode>("restore_node", { id }),
  listTrash: (spaceId: number) => invoke<TreeNode[]>("list_trash", { spaceId }),
  setLocked: (id: number, locked: boolean) => invoke<TreeNode>("set_locked", { id, locked }),
  setLayout: (id: number, layout: string) => invoke<TreeNode>("set_layout", { id, layout }),
  listVersions: (pageId: number) => invoke<PageVersion[]>("list_versions", { pageId }),
  getVersion: (id: number) => invoke<PageVersionBody>("get_version", { id }),
  restoreVersion: (id: number) => invoke<Page>("restore_version", { id }),

  notesVersion: () => invoke<number>("notes_version"),
  getFileMap: (spaceId: number | null) => invoke<FileMap>("get_file_map", { spaceId }),
  getBacklinks: (pageId: number) => invoke<Backlinks>("get_backlinks", { pageId }),

  getPageProperties: (pageId: number) => invoke<PageProperties>("get_page_properties", { pageId }),
  setPageProperties: (pageId: number, change: PropertiesChange) => invoke<PageProperties>("set_page_properties", { pageId, change }),
  listTags: (spaceId: number | null) => invoke<TagCount[]>("list_tags", { spaceId }),
  findPages: (tag: string | null, status: string | null, spaceId: number | null) => invoke<TreeNode[]>("find_pages", { tag, status, spaceId }),

  getPage: (id: number) => invoke<Page>("get_page", { id }),
  savePage: (id: number, content: string, expected: string | null = null) =>
    invoke<string | null>("save_page", { id, content, expected }),
  searchPages: (query: string, spaceId: number | null, limit = 20) =>
    invoke<TextMatch[]>("search_pages", { query, spaceId, limit }),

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
