import type { Space, TreeNode } from "../../../lib/types";

export interface TemplateRow {
  node: TreeNode;
  spaceName: string;
}

export function isTemplate(templates: TreeNode[], id: number): boolean {
  return templates.some((node) => node.id === id);
}

export function templateRows(templates: TreeNode[], spaces: Space[], currentSpaceId: number | null = null, query = ""): TemplateRow[] {
  const wanted = query.trim().toLowerCase();
  const matching = templates.filter((node) => node.title.toLowerCase().includes(wanted));
  const here = matching.filter((node) => node.space_id === currentSpaceId);
  const elsewhere = matching.filter((node) => node.space_id !== currentSpaceId);
  return [...here, ...elsewhere].map((node) => ({
    node,
    spaceName: spaces.find((space) => space.id === node.space_id)?.name ?? "",
  }));
}
