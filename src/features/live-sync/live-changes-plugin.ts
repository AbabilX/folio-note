import type { Node as ProseNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState, type Transaction } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import type { BlockDiff } from "./block-diff";

type LiveChangeAction = { kind: "mark"; diff: BlockDiff } | { kind: "clear" };

export const liveChangesKey = new PluginKey<DecorationSet>("liveChanges");

function blockStarts(doc: ProseNode): number[] {
  const starts: number[] = [];
  doc.forEach((_node, offset) => starts.push(offset));
  return [...starts, doc.content.size];
}

function removedSpot(): HTMLElement {
  const spot = document.createElement("div");
  spot.className = "live-removed";
  spot.setAttribute("aria-hidden", "true");
  return spot;
}

function buildDecorations(doc: ProseNode, diff: BlockDiff): DecorationSet {
  const starts = blockStarts(doc);
  const blockCount = starts.length - 1;
  const changed = diff.changed
    .filter((index) => index < blockCount)
    .map((index) => Decoration.node(starts[index], starts[index + 1], { class: "live-changed" }, { liveClass: "live-changed" }));
  const removed = diff.removedAt
    .filter((index) => index <= blockCount)
    .map((index) => Decoration.widget(starts[index], removedSpot, { side: -1, ignoreSelection: true, liveClass: "live-removed" }));
  return DecorationSet.create(doc, [...changed, ...removed]);
}

function touchedRanges(tr: Transaction): { from: number; to: number }[] {
  const ranges: { from: number; to: number }[] = [];
  tr.mapping.maps.forEach((stepMap, index) => {
    const later = tr.mapping.slice(index + 1);
    stepMap.forEach((_oldStart, _oldEnd, newStart, newEnd) => {
      ranges.push({ from: later.map(newStart, -1), to: later.map(newEnd, 1) });
    });
  });
  return ranges;
}

function withoutTouched(decorations: DecorationSet, tr: Transaction): DecorationSet {
  let remaining = decorations.map(tr.mapping, tr.doc);
  for (const range of touchedRanges(tr)) remaining = remaining.remove(remaining.find(range.from, range.to));
  return remaining;
}

export function liveChangesPlugin(): Plugin<DecorationSet> {
  return new Plugin<DecorationSet>({
    key: liveChangesKey,
    state: {
      init: () => DecorationSet.empty,
      apply(tr, decorations) {
        const action = tr.getMeta(liveChangesKey) as LiveChangeAction | undefined;
        if (action?.kind === "clear") return DecorationSet.empty;
        if (action?.kind === "mark") return buildDecorations(tr.doc, action.diff);
        return tr.docChanged ? withoutTouched(decorations, tr) : decorations;
      },
    },
    props: {
      decorations: (state) => liveChangesKey.getState(state),
    },
  });
}

export function markLiveChanges(tr: Transaction, diff: BlockDiff): Transaction {
  return tr.setMeta(liveChangesKey, { kind: "mark", diff }).setMeta("addToHistory", false);
}

export function clearLiveChanges(tr: Transaction): Transaction {
  return tr.setMeta(liveChangesKey, { kind: "clear" }).setMeta("addToHistory", false);
}

export function liveChangeClasses(state: EditorState): string[] {
  const decorations = liveChangesKey.getState(state)?.find() ?? [];
  return [...decorations]
    .sort((first, second) => first.from - second.from || Number(second.from === second.to) - Number(first.from === first.to))
    .map((decoration) => String(decoration.spec.liveClass));
}
