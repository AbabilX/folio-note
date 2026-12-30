import type { TreeNode } from "../../../lib/types";
import { MAX_ITEMS } from "../../../web-viewer/links/item-link";

/** Something in a shared folder that is not sent: a folder, or what lies under a page. */
export type LeftOut = { kind: "folder"; title: string } | { kind: "page"; title: string; pages: number };

export interface FolderContents {
  /** The pages and files directly in the folder, in the order of the sidebar (FOLIO_SHARE.md, section 4.1). */
  items: TreeNode[];
  leftOut: LeftOut[];
}

const NAMES_TOLD = 5;

type Children = Map<number | null, TreeNode[]>;

function childrenOf(nodes: TreeNode[]): Children {
  const children: Children = new Map();
  for (const node of nodes) {
    if (node.trashed_at !== null) continue;
    const siblings = children.get(node.parent_id);
    if (siblings) siblings.push(node);
    else children.set(node.parent_id, [node]);
  }
  return children;
}

/** The sub-pages of a page. The rows of a database page are not counted: they go as its table. */
function pagesUnder(node: TreeNode, children: Children, databaseIds: ReadonlySet<number>): number {
  if (databaseIds.has(node.id)) return 0;
  const inside = children.get(node.id) ?? [];
  return inside.reduce((total, child) => total + 1 + pagesUnder(child, children, databaseIds), 0);
}

export function folderContents(nodes: TreeNode[], folderId: number, databaseIds: ReadonlySet<number>): FolderContents {
  const children = childrenOf(nodes);
  const direct = [...(children.get(folderId) ?? [])].sort((a, b) => a.position - b.position);
  const leftOut = direct.flatMap((node): LeftOut[] => {
    if (node.kind === "folder") return [{ kind: "folder", title: node.title }];
    const pages = node.kind === "page" ? pagesUnder(node, children, databaseIds) : 0;
    return pages > 0 ? [{ kind: "page", title: node.title, pages }] : [];
  });
  return { items: direct.filter((node) => node.kind !== "folder"), leftOut };
}

/** The word for a folder that cannot be shared, as Rust has it too. */
export function folderProblem(items: number): "folder_empty" | "too_many_items" | null {
  if (items === 0) return "folder_empty";
  return items > MAX_ITEMS ? "too_many_items" : null;
}

export function hasSameItems(before: FolderContents | null, now: FolderContents): boolean {
  return before?.items.map((item) => item.id).join() === now.items.map((item) => item.id).join();
}

function leftOutName(left: LeftOut): string {
  const title = `“${left.title || "Untitled"}”`;
  if (left.kind === "folder") return `the folder ${title}`;
  return `${left.pages} ${left.pages === 1 ? "page" : "pages"} under ${title}`;
}

export function leftOutText(leftOut: LeftOut[]): string | null {
  if (leftOut.length === 0) return null;
  const more = leftOut.length - NAMES_TOLD;
  const names = leftOut.slice(0, NAMES_TOLD).map(leftOutName).join(", ");
  return `Not sent: ${names}${more > 0 ? ` and ${more} more` : ""}`;
}
