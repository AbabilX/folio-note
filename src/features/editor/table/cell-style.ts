import { Extension } from "@tiptap/core";
import type { EditorState } from "@tiptap/pm/state";
import { CellSelection } from "@tiptap/pm/tables";
import type { ChainedCommands } from "@tiptap/react";
import { cleanColor, type ColorName } from "../text-color/color-names";

export const CELL_ALIGNS = ["left", "center", "right"] as const;

export type CellAlign = (typeof CELL_ALIGNS)[number];

export const CellBackground = Extension.create({
  name: "cellBackground",

  addGlobalAttributes() {
    return [
      {
        types: ["tableCell", "tableHeader"],
        attributes: {
          background: {
            default: null,
            parseHTML: (element: HTMLElement) => cleanColor(element.getAttribute("data-background")),
            renderHTML: (attributes: Record<string, unknown>) => {
              const color = cleanColor(attributes.background);
              return color ? { "data-background": color } : {};
            },
          },
        },
      },
    ];
  },
});

export function setCellBackground(chain: ChainedCommands, color: ColorName | null): ChainedCommands {
  return chain.setCellAttribute("background", color);
}

export function setCellAlign(chain: ChainedCommands, align: CellAlign | null): ChainedCommands {
  return chain.setCellAttribute("align", align);
}

export function selectedCellValue(state: EditorState, name: "background" | "align"): unknown {
  const { selection } = state;
  if (selection instanceof CellSelection) return selection.$anchorCell.nodeAfter?.attrs[name] ?? null;
  const { $from } = selection;
  for (let depth = $from.depth; depth > 0; depth--) {
    const node = $from.node(depth);
    if (node.type.spec.tableRole === "cell" || node.type.spec.tableRole === "header_cell") return node.attrs[name] ?? null;
  }
  return null;
}
