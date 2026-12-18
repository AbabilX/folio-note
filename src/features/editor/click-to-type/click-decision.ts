export interface MeasuredBlock {
  kind: "text" | "solid";
  top: number;
  bottom: number;
  emptyParagraph: boolean;
}

export type ClickDecision = { action: "none" } | { action: "focus"; index: number } | { action: "insert"; index: number };

interface ClickInput {
  blocks: MeasuredBlock[];
  clickY: number;
  locked: boolean;
}

const NOTHING: ClickDecision = { action: "none" };

function belowLastBlock(blocks: MeasuredBlock[]): ClickDecision {
  const lastIndex = blocks.length - 1;
  if (blocks[lastIndex].emptyParagraph) return { action: "focus", index: lastIndex };
  return { action: "insert", index: blocks.length };
}

function aboveFirstBlock(first: MeasuredBlock): ClickDecision {
  if (first.emptyParagraph) return { action: "focus", index: 0 };
  return first.kind === "solid" ? { action: "insert", index: 0 } : NOTHING;
}

function betweenBlocks(blocks: MeasuredBlock[], nextIndex: number): ClickDecision {
  const before = blocks[nextIndex - 1];
  const after = blocks[nextIndex];
  if (before.emptyParagraph) return { action: "focus", index: nextIndex - 1 };
  if (after.emptyParagraph) return { action: "focus", index: nextIndex };
  if (before.kind === "text" && after.kind === "text") return NOTHING;
  return { action: "insert", index: nextIndex };
}

export function decideClick({ blocks, clickY, locked }: ClickInput): ClickDecision {
  if (locked || blocks.length === 0) return NOTHING;
  if (clickY >= blocks[blocks.length - 1].bottom) return belowLastBlock(blocks);
  if (clickY < blocks[0].top) return aboveFirstBlock(blocks[0]);
  const nextIndex = blocks.findIndex((block) => clickY < block.top);
  if (nextIndex > 0 && clickY >= blocks[nextIndex - 1].bottom) return betweenBlocks(blocks, nextIndex);
  return NOTHING;
}
