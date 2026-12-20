import type { JSONContent } from "@tiptap/react";
import { notes } from "../../../lib/api-notes";
import { usePageReloadStore } from "../../../stores/page-reload-store";
import { useToastStore } from "../../../stores/toast-store";
import { useLiveSyncStore } from "../../live-sync";
import { undoTurnChanges } from "../model/changes-actions";
import type { TurnChangeItem, UndoStep } from "../model/changes-model";
import { blockHunks, parseDoc, type BlockHunk } from "./review-diff";
import { normalizeDoc } from "./review-normalize";
import { revertOnCurrent } from "./review-rebase";
import { beforeVersionCandidates, pickTurnBodies, type TurnBodies } from "./review-source";
import { reviewFreshness, type Freshness } from "./review-freshness";
import { stepsWithout } from "./review-state";

export interface PageReview {
  pageId: number;
  bodies: TurnBodies;
  before: JSONContent;
  after: JSONContent;
  current: JSONContent;
  hunks: BlockHunk[];
  userEdited: boolean;
  freshness: Freshness;
}

export function isBodyEdit(item: TurnChangeItem): boolean {
  return item.kind === "page" && item.action === "edited" && !item.tools.some((tool) => tool.startsWith("create"));
}

export async function loadPageReview(item: TurnChangeItem, turnEndedAt?: number): Promise<PageReview | null> {
  const bodies = pickTurnBodies(await notes.listAgentChanges(item.nodeId), item.tools);
  if (!bodies) return null;
  const page = await notes.getPage(item.nodeId);
  const before = normalizeDoc(parseDoc(bodies.before));
  const after = normalizeDoc(parseDoc(bodies.after));
  const current = normalizeDoc(parseDoc(page.content));
  const hunks = blockHunks(before, after);
  const userEdited = blockHunks(after, current).length > 0;
  const matchesBefore = blockHunks(before, current).length === 0;
  const freshness = reviewFreshness({ agentChanged: hunks.length > 0, matchesBefore, userEdited, newestChangeAt: bodies.lastAt, turnEndedAt });
  return { pageId: item.nodeId, bodies, before, after, current, hunks, userEdited, freshness };
}

async function findBeforeVersion(pageId: number, bodies: TurnBodies): Promise<number | null> {
  if (bodies.before === "") return null;
  const versions = await notes.listVersions(pageId);
  for (const id of beforeVersionCandidates(versions, bodies.firstAt)) {
    const version = await notes.getVersion(id);
    if (version.content === bodies.before) return id;
  }
  return null;
}

function afterPageChange(pageId: number) {
  usePageReloadStore.getState().reload(pageId);
  useLiveSyncStore.getState().bump();
}

export async function revertWholePage(review: PageReview): Promise<void> {
  const versionId = await findBeforeVersion(review.pageId, review.bodies);
  if (versionId !== null) await notes.restoreVersion(versionId);
  else await notes.savePage(review.pageId, review.bodies.before);
  afterPageChange(review.pageId);
}

export function canRevertOnCurrent(review: PageReview, hunks: BlockHunk[]): boolean {
  return revertOnCurrent(review.before, review.after, review.current, hunks) !== null;
}

export async function revertSomeHunks(review: PageReview, hunks: BlockHunk[]): Promise<void> {
  const doc = revertOnCurrent(review.before, review.after, review.current, hunks);
  if (!doc) throw new Error("This part was changed after the agent, so it can't be reverted on its own.");
  await notes.savePage(review.pageId, JSON.stringify(doc));
  afterPageChange(review.pageId);
}

async function revertPagesByReview(items: TurnChangeItem[], turnEndedAt?: number): Promise<{ handled: number[]; failed: number }> {
  const handled: number[] = [];
  let failed = 0;
  for (const item of items.filter(isBodyEdit)) {
    try {
      const review = await loadPageReview(item, turnEndedAt);
      if (!review) continue;
      if (review.freshness === "fresh") await revertWholePage(review);
      handled.push(item.nodeId);
    } catch (error) {
      useToastStore.getState().show(String(error));
      handled.push(item.nodeId);
      failed += 1;
    }
  }
  return { handled, failed };
}

export async function revertItems(items: TurnChangeItem[], steps: UndoStep[], turnEndedAt?: number): Promise<boolean> {
  const ids = items.map((item) => item.nodeId);
  const pages = await revertPagesByReview(items, turnEndedAt);
  const rest = stepsWithout(steps, pages.handled).filter((step) => ids.includes(step.nodeId));
  const restOk = await undoTurnChanges(rest);
  return restOk && pages.failed === 0;
}

export async function pagesEditedAfterAgent(items: TurnChangeItem[], turnEndedAt?: number): Promise<string[]> {
  const titles: string[] = [];
  for (const item of items.filter(isBodyEdit)) {
    const review = await loadPageReview(item, turnEndedAt).catch(() => null);
    if (review?.userEdited && review.freshness === "fresh") titles.push(item.title);
  }
  return titles;
}
