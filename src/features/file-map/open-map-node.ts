import type { MapNode } from "../../lib/types";
import { useFileMapStore } from "../../stores/file-map-store";
import { usePanesStore } from "../../stores/panes-store";
import { useSpacesStore } from "../../stores/spaces-store";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { useViewerStore } from "../../stores/viewer-store";
import { folderChain } from "../quick-switcher/model/folder-chain";

let openSeq = 0;

async function ensureSpaceLoaded(spaceId: number): Promise<boolean> {
  const token = ++openSeq;
  const spaces = useSpacesStore.getState();
  if (spaces.activeSpaceId !== spaceId) spaces.switchTo(spaceId);
  if (useTreeStore.getState().spaceId !== spaceId) {
    await useTreeStore.getState().load(spaceId);
  }
  return token === openSeq;
}

export async function openMapNode(node: MapNode, beside: boolean): Promise<void> {
  if (node.kind === "file") {
    if (node.attachment_id) useViewerStore.getState().openById(node.attachment_id);
    return;
  }

  if (beside && node.kind === "page") {
    usePanesStore.getState().openSide({ kind: "page", nodeId: node.id, title: node.title });
    return;
  }

  try {
    const fresh = await ensureSpaceLoaded(node.space_id);
    if (!fresh) return;
    if (node.kind === "folder") {
      const { nodes, openFolders } = useTreeStore.getState();
      const target = nodes.find((item) => item.id === node.id);
      if (target) {
        const wanted = folderChain(nodes, target);
        useTreeStore.setState({ openFolders: [...new Set([...openFolders, ...wanted])], targetId: target.id });
      }
      useFileMapStore.getState().closeMap();
      return;
    }
    useFileMapStore.getState().closeMap();
    useTreeStore.getState().select(node.id);
  } catch (error) {
    useToastStore.getState().show(String(error));
  }
}
