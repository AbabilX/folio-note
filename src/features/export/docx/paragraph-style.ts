import { BorderStyle, type IParagraphOptions } from "docx";
import type { BlockContext } from "./docx-types";

const INDENT_STEP = 720;

export function paragraphStyle(context: BlockContext): IParagraphOptions {
  const depth = context.level + (context.quoted ? 1 : 0);
  return {
    indent: depth > 0 ? { left: depth * INDENT_STEP } : undefined,
    border: context.quoted
      ? { left: { style: BorderStyle.SINGLE, size: 12, color: "BBBBBB", space: 8 } }
      : undefined,
  };
}
