import type { PaneTab } from "../../split-view/model/pane-tabs";
import type { ContextItem } from "./types";

interface NamedNode {
  id: number;
  title: string;
  kind: string;
}

export interface SidePaneView {
  sideOpen: boolean;
  tab: PaneTab | null;
}

function isPage(nodes: NamedNode[], id: number): boolean {
  return nodes.some((node) => node.id === id && node.kind === "page");
}

export function visiblePageIds(mainId: number | null, side: SidePaneView, nodes: NamedNode[]): number[] {
  const candidates: number[] = [];
  if (mainId !== null) candidates.push(mainId);
  if (side.sideOpen && side.tab?.kind === "page") candidates.push(side.tab.nodeId);
  const pageIds = candidates.filter((id) => isPage(nodes, id));
  return [...new Set(pageIds)];
}

export function computeAutoMentions(visibleIds: number[], dismissedIds: number[], manualIds: number[]): number[] {
  return visibleIds.filter((id) => !dismissedIds.includes(id) && !manualIds.includes(id));
}

export function manualPageIds(pages: Pick<ContextItem, "id" | "excerpt">[]): number[] {
  return pages.filter((page) => !page.excerpt).map((page) => page.id);
}

export function autoContextItems(autoIds: number[], nodes: NamedNode[]): ContextItem[] {
  return autoIds.flatMap((id) => {
    const node = nodes.find((item) => item.id === id);
    return node ? [{ id: node.id, title: node.title, kind: node.kind }] : [];
  });
}

export function sameIds(first: number[], second: number[]): boolean {
  return first.length === second.length && first.every((id, index) => id === second[index]);
}
