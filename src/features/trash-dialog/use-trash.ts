import { useCallback, useEffect, useState } from "react";
import { notes } from "../../lib/api-notes";
import type { TreeNode } from "../../lib/types";
import { useLiveSyncStore } from "../live-sync";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export function useTrash() {
  const spaceId = useTreeStore((state) => state.spaceId);
  const [items, setItems] = useState<TreeNode[] | null>(null);
  const liveTick = useLiveSyncStore((state) => state.tick);

  const reload = useCallback(async () => {
    if (spaceId === null) return;
    try {
      setItems(await notes.listTrash(spaceId));
    } catch (error) {
      report(error);
    }
  }, [spaceId]);

  useEffect(() => {
    reload();
  }, [reload, liveTick]);

  async function restore(id: number) {
    try {
      await notes.restoreNode(id);
      if (spaceId !== null) await useTreeStore.getState().load(spaceId);
    } catch (error) {
      report(error);
    }
    await reload();
  }

  async function deleteForever(id: number) {
    try {
      await notes.deleteNode(id);
    } catch (error) {
      report(error);
    }
    await reload();
  }

  async function emptyTrash() {
    for (const node of items ?? []) {
      try {
        await notes.deleteNode(node.id);
      } catch (error) {
        report(error);
        break;
      }
    }
    await reload();
  }

  return { items, restore, deleteForever, emptyTrash };
}
