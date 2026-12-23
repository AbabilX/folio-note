import { describe, expect, test } from "bun:test";
import type { JSONContent } from "@tiptap/core";
import { undo } from "@tiptap/pm/history";
import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import type { EditorState } from "@tiptap/pm/state";
import { dropTarget } from "../drag-handle/drop-target";
import { dispatchAsOneStep } from "./apply-block-change";
import { blockRange, type BlockRange } from "./block-range";
import { visibleBlocks } from "./block-tree";
import { deleteBlocks, duplicateBlocks } from "./edit-blocks";
import { indentBlocks, outdentBlocks } from "./indent-blocks";
import { moveBlocks, relocateWithSelection, type BlockChange } from "./move-blocks";
import { bullets, callout, code, columns, divider, draw, fakeView, heading, image, liveState, numbers, paragraph, quote, sampleTable, todos, toggle } from "./sample-blocks";
import { TURN_KINDS, turnBlocksInto } from "./turn-into";

type Random = (limit: number) => number;

function randomFrom(seed: number): Random {
  let value = seed;
  return (limit) => {
    value = (value * 1103515245 + 12345) % 2147483648;
    return Math.floor((value / 2147483648) * limit);
  };
}

const page = (): JSONContent[] => [
  heading("শিরোনাম"),
  bullets("a1", ["a2", numbers("n1", ["n2", todos("t1", "t2")]), paragraph("under a2")], "a3"),
  toggle("fold", paragraph("in1"), bullets("in2", "in3"), toggle("deep", callout("in4"))),
  columns([paragraph("left"), numbers("l1", "l2")], [image("p"), quote("q1", "q2")]),
  sampleTable(),
  todos(["d1", code("x = 1\ny = 2")], "d2"),
  divider,
  paragraph("শেষ"),
];

function inventory(doc: ProseMirrorNode): string[] {
  const found: string[] = [];
  doc.descendants((node) => {
    if (node.isText) found.push(...node.text!.split(/\n/));
    else if (node.isAtom && node.type.name !== "hardBreak") found.push(node.type.name);
  });
  return found.filter(Boolean).sort();
}

function randomRange(doc: ProseMirrorNode, random: Random): BlockRange {
  const blocks = visibleBlocks(doc);
  const anchor = random(blocks.length);
  const head = Math.min(blocks.length - 1, anchor + (random(3) === 0 ? random(5) : 0));
  return blockRange(doc, { anchor: blocks[anchor], head: blocks[head] })!;
}

function randomChange(state: EditorState, random: Random): BlockChange | null {
  const range = randomRange(state.doc, random);
  const kind = random(8);
  if (kind < 2) return moveBlocks(state, range, kind === 0 ? "up" : "down");
  if (kind === 2) return indentBlocks(state, range);
  if (kind === 3) return outdentBlocks(state, range);
  if (kind === 4) return turnBlocksInto(state, range, TURN_KINDS[random(TURN_KINDS.length)]);
  const blocks = visibleBlocks(state.doc);
  const target = dropTarget(state.doc, range, blocks[random(blocks.length)], random(2) ? "before" : "after");
  return target === null ? null : relocateWithSelection(state, range, target);
}

describe("long random editing", () => {
  test("never loses or repeats a word and always keeps a valid page", () => {
    let changes = 0;
    for (let seed = 1; seed <= 60; seed++) {
      const random = randomFrom(seed);
      let state = liveState(...page());
      const everything = inventory(state.doc);
      for (let step = 0; step < 40; step++) {
        const change = randomChange(state, random);
        if (!change) continue;
        const before = draw(state.doc);
        const next = state.apply(change.tr);
        next.doc.check();
        expect({ seed, step, before, left: inventory(next.doc) }).toEqual({ seed, step, before, left: everything });
        expect(blockRange(next.doc, change.pick)).not.toBeNull();
        state = next;
        changes++;
      }
    }
    expect(changes).toBeGreaterThan(1000);
  });

  test("delete takes only the picked words, duplicate adds only them again", () => {
    for (let seed = 200; seed < 320; seed++) {
      const state = liveState(...page());
      const range = randomRange(state.doc, randomFrom(seed));
      const picked = range.nodes.flatMap((node) => inventory(state.schema.nodes.doc.create(null, node)));
      const [deleted, doubled] = [deleteBlocks(state, range)!, duplicateBlocks(state, range)!];
      deleted.tr.doc.check();
      doubled.tr.doc.check();
      expect([...inventory(deleted.tr.doc), ...picked].sort()).toEqual(inventory(state.doc));
      expect(inventory(doubled.tr.doc)).toEqual([...inventory(state.doc), ...picked].sort());
    }
  });

  test("undo takes every change back, one step each", () => {
    for (let seed = 100; seed < 115; seed++) {
      const random = randomFrom(seed);
      const view = fakeView(liveState(...page()));
      const seen = [view.state.doc];
      for (let step = 0; step < 20; step++) {
        const change = randomChange(view.state, random);
        if (!change) continue;
        dispatchAsOneStep(view, change.tr);
        seen.push(view.state.doc);
      }
      for (const doc of seen.reverse().slice(1)) {
        undo(view.state, view.dispatch);
        expect(draw(view.state.doc)).toBe(draw(doc));
        expect(view.state.doc.eq(doc)).toBe(true);
      }
    }
  });
});
