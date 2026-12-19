import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useTreeStore } from "../../../stores/tree-store";

const NODE_TYPE = "application/x-folio-node";

export function attachNode(id: number): boolean {
  const node = useTreeStore.getState().nodes.find((item) => item.id === id && item.trashed_at === null);
  if (!node) return false;
  const context = useAgentContextStore.getState();
  context.attach({ id: node.id, title: node.title, kind: node.kind });
  context.requestFocus();
  return true;
}

export function carriesFolioNode(types: readonly string[]): boolean {
  return types.includes(NODE_TYPE);
}

export function droppedNodeId(data: DataTransfer): number | null {
  const id = Number(data.getData(NODE_TYPE));
  return Number.isInteger(id) && id > 0 ? id : null;
}
