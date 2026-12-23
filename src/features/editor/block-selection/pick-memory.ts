import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { BlockPick } from "./block-range";

export interface PickedDoc {
  doc: ProseMirrorNode;
  pick: BlockPick;
}

const REMEMBERED_CHANGES = 100;

export function rememberPicks(memory: PickedDoc[], ...entries: PickedDoc[]): PickedDoc[] {
  return [...memory, ...entries].slice(-2 * REMEMBERED_CHANGES);
}

export function recallPick(memory: PickedDoc[], doc: ProseMirrorNode): BlockPick | null {
  for (let index = memory.length - 1; index >= 0; index--) {
    if (memory[index].doc.eq(doc)) return memory[index].pick;
  }
  return null;
}
