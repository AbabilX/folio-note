import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { soleLinkOf } from "../link-card/link-card-paragraphs";
import { databaseLinkOf, type DatabaseLink } from "./database-href";

export interface DatabaseBlock extends DatabaseLink {
  key: string;
  title: string;
}

export interface PlacedDatabaseBlock extends DatabaseBlock {
  from: number;
  to: number;
}

function linkIn(block: ProseMirrorNode): (DatabaseLink & { title: string }) | null {
  const sole = block.type.name === "paragraph" ? soleLinkOf(block) : null;
  const link = sole && databaseLinkOf(sole.href);
  return sole && link ? { ...link, title: sole.text } : null;
}

export function isDatabaseParagraph(block: ProseMirrorNode): boolean {
  return linkIn(block) !== null;
}

export function findDatabaseBlocks(doc: ProseMirrorNode): PlacedDatabaseBlock[] {
  const found: PlacedDatabaseBlock[] = [];
  doc.forEach((block, from) => {
    const link = linkIn(block);
    if (!link) return;
    const place = found.filter((other) => other.databaseId === link.databaseId).length;
    found.push({ key: `database:${link.databaseId}:${place}`, ...link, from, to: from + block.nodeSize });
  });
  return found;
}
