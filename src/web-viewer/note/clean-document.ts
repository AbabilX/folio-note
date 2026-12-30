import type { JSONContent } from "@tiptap/core";
import type { Attachment } from "../../lib/types";
import { itemOfLink } from "../links/item-link";
import { cleanAttributes } from "./attribute-rules";

export const MAX_DEPTH = 200;
export const MAX_PARTS = 200_000;
const MAX_CHARACTERS = 12_000_000;
const LONG_WORD = 10_000;
const MAX_LONG_WORD_CHARACTERS = 200_000;
const NEW_TAB = { target: "_blank", rel: "noopener noreferrer" };

type Mark = NonNullable<JSONContent["marks"]>[number];

interface Step {
  source: unknown;
  depth: number;
  siblings: JSONContent[];
  index: number;
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value);
const isListOrMissing = (value: unknown): value is unknown[] | undefined => value === undefined || Array.isArray(value);
const isObjectOrMissing = (value: unknown): value is Record<string, unknown> | undefined => value === undefined || isObject(value);

/** Null for a wrong shape, "drop" for a link that must stay plain text. */
function cleanMark(source: unknown, items: number): Mark | "drop" | null {
  if (!isObject(source) || typeof source.type !== "string" || !isObjectOrMissing(source.attrs)) return null;
  if (source.type === "link" && itemOfLink(source.attrs?.href, items) !== null) return { type: "link", attrs: { href: source.attrs?.href } };
  const attrs = source.attrs && cleanAttributes(source.attrs);
  if (source.type === "link") return attrs?.href ? { type: "link", attrs: { ...attrs, ...NEW_TAB } } : "drop";
  return attrs ? { type: source.type, attrs } : { type: source.type };
}

function cleanMarks(source: unknown[], items: number): Mark[] | null {
  const marks = source.map((mark) => cleanMark(mark, items));
  return marks.includes(null) ? null : (marks.filter((mark) => mark !== "drop") as Mark[]);
}

function cleanNode(source: unknown, files: Map<string, Attachment>, items: number): JSONContent | null {
  if (!isObject(source) || typeof source.type !== "string" || !isObjectOrMissing(source.attrs)) return null;
  if (!isListOrMissing(source.content) || !isListOrMissing(source.marks)) return null;
  if (source.type === "text" && typeof source.text !== "string") return null;
  const node: JSONContent = { type: source.type };
  if (source.attrs) node.attrs = cleanAttributes(source.attrs);
  if (source.type === "text") node.text = source.text as string;
  const marks = cleanMarks(source.marks ?? [], items);
  if (!marks) return null;
  if (marks.length > 0) node.marks = marks;
  if (source.type === "attachment" && files.get(String(node.attrs?.id))?.kind === "other") node.attrs!.kind = "other";
  return node;
}

function charactersIn(node: JSONContent): number {
  const values = [node.text, ...Object.values(node.attrs ?? {})];
  return values.reduce<number>((total, value) => total + (typeof value === "string" ? value.length : 0), 0);
}

/** A browser takes about 15 seconds to wrap one word of a million letters. */
function charactersInLongWords(text = ""): number {
  if (text.length < LONG_WORD) return 0;
  return text.split(/\s/).reduce((total, word) => total + (word.length < LONG_WORD ? 0 : word.length), 0);
}

/**
 * A copy of the stored document with only what the page may draw, or null when
 * it is not a document. It walks with a list, not with recursion, so a very
 * deep document cannot overflow the stack. `items` is how many items the shared
 * folder has: links between them stay.
 */
export function cleanDocument(source: unknown, files: Map<string, Attachment>, items = 0): JSONContent | null {
  const top: JSONContent[] = [];
  const steps: Step[] = [{ source, depth: 1, siblings: top, index: 0 }];
  let parts = 0;
  let characters = 0;
  let longWordCharacters = 0;

  for (let step = steps.pop(); step; step = steps.pop()) {
    const node = cleanNode(step.source, files, items);
    if (!node) return null;
    step.siblings[step.index] = node;
    const children = (step.source as JSONContent).content;
    parts += 1 + (node.marks?.length ?? 0) + Number(node.attrs?.colspan ?? 0);
    characters += charactersIn(node);
    longWordCharacters += charactersInLongWords(node.text);
    if (children) {
      if (step.depth >= MAX_DEPTH || parts + steps.length + children.length > MAX_PARTS) return null;
      const siblings: JSONContent[] = (node.content = new Array(children.length));
      for (let index = 0; index < children.length; index += 1) steps.push({ source: children[index], depth: step.depth + 1, siblings, index });
    }
    if (parts > MAX_PARTS || characters > MAX_CHARACTERS || longWordCharacters > MAX_LONG_WORD_CHARACTERS) return null;
  }
  return top[0].type === "doc" ? top[0] : null;
}
