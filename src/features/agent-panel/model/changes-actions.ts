import { notes } from "../../../lib/api-notes";
import type { AgentChange } from "../../../lib/types";
import { usePageReloadStore } from "../../../stores/page-reload-store";
import { usePanesStore } from "../../../stores/panes-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useToastStore } from "../../../stores/toast-store";
import { useTreeStore } from "../../../stores/tree-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { useLiveSyncStore } from "../../live-sync";
import { useEssentialsStore } from "../../sidebar/essentials/essentials-store";
import type { TurnChangeItem, UndoStep } from "./changes-model";

interface NodeSnapshot {
  space_id?: number;
  parent_id?: number | null;
  title?: string;
  icon?: string;
  position?: number;
  attachment_id?: string | null;
}

function parseSnapshot(raw: string): NodeSnapshot | null {
  try {
    const value = JSON.parse(raw);
    return value && typeof value === "object" ? (value as NodeSnapshot) : null;
  } catch {
    return null;
  }
}

async function takeChange(
  nodeId: number,
  matcher: (tool: string) => boolean,
  usedIds: Set<number>,
): Promise<AgentChange | null> {
  const list = await notes.listAgentChanges(nodeId);
  const found = list.find((entry) => !usedIds.has(entry.id) && matcher(entry.tool)) ?? null;
  if (found) usedIds.add(found.id);
  return found;
}

async function undoLook(step: UndoStep, usedIds: Set<number>): Promise<void> {
  if (step.action === "pinned") await notes.unpinEssential(step.nodeId);
  if (step.action === "unpinned") await notes.pinEssential(step.nodeId);
  if (step.action === "icon") {
    const change = await takeChange(step.nodeId, (tool) => tool === "set_icon", usedIds);
    const before = change ? parseSnapshot(change.before) : null;
    if (!before || typeof before.title !== "string") throw new Error("Could not find the previous icon.");
    await notes.renameNode(step.nodeId, before.title, before.icon ?? "");
  }
  await useEssentialsStore.getState().load();
}

async function undoOne(step: UndoStep, usedIds: Set<number>): Promise<void> {
  if (step.action === "icon" || step.action === "pinned" || step.action === "unpinned") return undoLook(step, usedIds);
  if (step.action === "created" || step.action === "restored") {
    await notes.trashNode(step.nodeId);
    usePanesStore.getState().closePage(step.nodeId);
    if (useTreeStore.getState().selectedId === step.nodeId) useTreeStore.getState().select(null);
    return;
  }
  if (step.action === "trashed") {
    await notes.restoreNode(step.nodeId);
    return;
  }
  if (step.action === "renamed") {
    const change = await takeChange(step.nodeId, (tool) => tool === "rename_node", usedIds);
    const before = change ? parseSnapshot(change.before) : null;
    if (!before || typeof before.title !== "string") throw new Error("Could not find the previous name.");
    await notes.renameNode(step.nodeId, before.title, before.icon ?? "");
    return;
  }
  if (step.action === "moved") {
    const change = await takeChange(step.nodeId, (tool) => tool === "move_node", usedIds);
    const before = change ? parseSnapshot(change.before) : null;
    if (!before || typeof before.position !== "number") throw new Error("Could not find the previous folder.");
    await notes.moveNode(step.nodeId, before.parent_id ?? null, before.position, before.space_id);
    return;
  }
  if (step.kind === "file") {
    const change = await takeChange(step.nodeId, (tool) => tool === step.tool || tool === "write_file", usedIds);
    const before = change ? parseSnapshot(change.before) : null;
    if (!before || typeof before.attachment_id !== "string") throw new Error("Could not find the previous file version.");
    await notes.restoreFileAttachment(step.nodeId, before.attachment_id);
    return;
  }
  const versions = await notes.listVersions(step.nodeId);
  const before = versions.find((version) => version.source === "you");
  if (before) {
    await notes.restoreVersion(before.id);
  } else {
    await notes.savePage(step.nodeId, "");
  }
  usePageReloadStore.getState().reload(step.nodeId);
}

export async function undoTurnChanges(steps: UndoStep[]): Promise<boolean> {
  const usedIds = new Set<number>();
  let failed = 0;
  for (const step of steps) {
    try {
      await undoOne(step, usedIds);
    } catch (error) {
      failed += 1;
      useToastStore.getState().show(String(error));
    }
  }
  useLiveSyncStore.getState().bump();
  return failed === 0;
}

export async function reviewChangedItem(item: TurnChangeItem): Promise<void> {
  if (item.trashed) return;
  const spaces = useSpacesStore.getState();
  if (item.spaceId !== undefined && spaces.activeSpaceId !== item.spaceId) {
    spaces.switchTo(item.spaceId);
    await useTreeStore.getState().load(item.spaceId);
  }
  const tree = useTreeStore.getState();
  const node = tree.nodes.find((entry) => entry.id === item.nodeId);
  if (node?.kind === "file" && node.attachment_id) {
    await useViewerStore.getState().openById(node.attachment_id);
    return;
  }
  if (node?.kind === "folder") {
    if (!tree.openFolders.includes(node.id)) tree.toggleFolder(node.id);
    return;
  }
  tree.select(item.nodeId);
}
