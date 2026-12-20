import { AlignmentType, BorderStyle, type IParagraphOptions } from "docx";
import type { BlockContext } from "./docx-types";

const INDENT_STEP = 720;

const ALIGNMENTS = { left: AlignmentType.LEFT, center: AlignmentType.CENTER, right: AlignmentType.RIGHT };

export function paragraphStyle(context: BlockContext): IParagraphOptions {
  const depth = context.level + (context.quoted ? 1 : 0);
  return {
    alignment: context.align ? ALIGNMENTS[context.align] : undefined,
    indent: depth > 0 ? { left: depth * INDENT_STEP } : undefined,
    border: context.quoted
      ? { left: { style: BorderStyle.SINGLE, size: 12, color: "BBBBBB", space: 8 } }
      : undefined,
  };
}
