import { cleanCaption, validAlign, validWidth } from "../../features/editor/attachment-node/attachment-markdown";
import { cleanColor } from "../../features/editor/text-color/color-names";
import { safeLink } from "../links/safe-link";

/** Gives the value to use, or null when the block's own default must be used. */
type AttributeRule = (value: unknown) => unknown;

const LONGEST_SPAN = 200;

const text: AttributeRule = (value) => (typeof value === "string" ? value : null);
const flag: AttributeRule = (value) => (typeof value === "boolean" ? value : null);
const wholeNumber: AttributeRule = (value) => (Number.isSafeInteger(value) ? value : null);
const fileSize: AttributeRule = (value) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const span: AttributeRule = (value) => (Number.isInteger(value) && Number(value) >= 1 && Number(value) <= LONGEST_SPAN ? value : null);
const listType: AttributeRule = (value) => (typeof value === "string" && /^[1aAiI]$/.test(value) ? value : null);
const never: AttributeRule = () => null;

function columnWidths(value: unknown): unknown {
  return Array.isArray(value) && value.length <= LONGEST_SPAN && value.every(validWidth) ? value : null;
}

export const ATTRIBUTE_RULES: Record<string, AttributeRule> = {
  level: wholeNumber,
  start: wholeNumber,
  type: listType,
  checked: flag,
  colspan: span,
  rowspan: span,
  colwidth: columnWidths,
  align: validAlign,
  background: cleanColor,
  color: cleanColor,
  id: text,
  name: text,
  kind: text,
  mime: text,
  size: fileSize,
  width: validWidth,
  caption: (value) => cleanCaption(value) && value,
  icon: text,
  language: text,
  latex: text,
  title: text,
  href: safeLink,
  target: never,
  rel: never,
  class: never,
};

export function cleanAttributes(attributes: object): Record<string, unknown> {
  const given = new Map<string, unknown>(Object.entries(attributes));
  const kept: Record<string, unknown> = {};
  for (const [name, rule] of Object.entries(ATTRIBUTE_RULES)) {
    if (!given.has(name)) continue;
    const stored = given.get(name);
    const value = rule(stored);
    if (value !== null || stored === null) kept[name] = value;
  }
  return kept;
}
