import type { TreeNode } from "../../../lib/types";
import type { StoreDeps } from "./store-deps";

type NoteCalls = StoreDeps["notes"];

export interface PageTree {
  reload: () => void;
  replace: (node: TreeNode) => void;
  closePage: (nodeId: number) => void;
}

export function notesWithTree(notes: NoteCalls, tree: PageTree, reloadDelay: number): NoteCalls {
  let timer: ReturnType<typeof setTimeout> | undefined;

  function reloadSoon() {
    clearTimeout(timer);
    timer = setTimeout(tree.reload, reloadDelay);
  }

  async function thenReload<Result>(call: Promise<Result>): Promise<Result> {
    const result = await call;
    reloadSoon();
    return result;
  }

  return {
    ...notes,
    createNode: (...input) => thenReload(notes.createNode(...input)),
    duplicateNode: (id) => thenReload(notes.duplicateNode(id)),
    moveNode: (...input) => thenReload(notes.moveNode(...input)),
    trashNode: async (id) => {
      await notes.trashNode(id);
      tree.closePage(id);
      reloadSoon();
    },
    renameNode: async (...input) => {
      const node = await notes.renameNode(...input);
      tree.replace(node);
      return node;
    },
  };
}
