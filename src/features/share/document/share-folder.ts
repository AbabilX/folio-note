import { notes } from "../../../lib/api-notes";
import type { TreeNode } from "../../../lib/types";
import { useDatabaseIdsStore } from "../../database/store";
import { folderContents, folderProblem, type FolderContents } from "./folder-items";
import { sharePage, type SharePage } from "./share-page";

export type ShareItem = { kind: "page"; title: string; page: SharePage } | { kind: "file"; title: string; icon: string; file: string };

/** The folder of FOLIO_SHARE.md, section 4.1. */
export interface ShareFolder {
  icon: string;
  items: ShareItem[];
}

export interface ReadFolder extends FolderContents {
  folder: TreeNode;
}

/** The folder as it is stored now. No page is read yet. */
export async function readFolder({ id, space_id }: TreeNode): Promise<ReadFolder> {
  await useDatabaseIdsStore.getState().load();
  const nodes = await notes.listNodes(space_id);
  const folder = nodes.find((node) => node.id === id && node.trashed_at === null);
  if (!folder) throw "page_gone";
  return { folder, ...folderContents(nodes, id, useDatabaseIdsStore.getState().ids) };
}

export async function buildFolder({ folder, items }: ReadFolder): Promise<ShareFolder> {
  const problem = folderProblem(items.length);
  if (problem) throw problem;
  const indexes = new Map(items.map((item, index) => [item.id, index]));
  const shared = items.map(async (node): Promise<ShareItem> => {
    if (node.kind === "file") return { kind: "file", title: node.title, icon: node.icon, file: node.attachment_id ?? "missing" };
    return { kind: "page", title: node.title, page: await sharePage(node, indexes) };
  });
  return { icon: folder.icon, items: await Promise.all(shared) };
}
