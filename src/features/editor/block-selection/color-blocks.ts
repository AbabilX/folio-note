import type { EditorState } from "@tiptap/pm/state";
import type { ColorName } from "../text-color/color-names";
import type { BlockRange } from "./block-range";
import type { BlockChange } from "./move-blocks";

export type ColorMarkName = "textColor" | "highlight";

export function colorBlocks(state: EditorState, range: BlockRange, mark: ColorMarkName, color: ColorName | null): BlockChange | null {
  const { tr, schema } = state;
  if (color) tr.addMark(range.from, range.to, schema.marks[mark].create({ color }));
  else tr.removeMark(range.from, range.to, schema.marks[mark]);
  if (!tr.docChanged) return null;
  return { tr, pick: { anchor: range.from, head: range.to - range.nodes[range.nodes.length - 1].nodeSize } };
}

export function blocksColor(range: BlockRange, mark: ColorMarkName): ColorName | null {
  const colors = new Set<ColorName | null>();
  for (const block of range.nodes) {
    block.descendants((node, _pos, parent) => {
      if (node.isText && parent?.type.allowsMarkType(node.type.schema.marks[mark])) {
        colors.add(node.marks.find((item) => item.type.name === mark)?.attrs.color ?? null);
      }
    });
  }
  return colors.size === 1 ? [...colors][0] : null;
}
