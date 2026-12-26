import { Extension, type JSONContent } from "@tiptap/core";
import { readMarker } from "./callout-looks";
import { readNamedCallout } from "./named-callout";
import { namedCalloutBlocks } from "./named-callout-blocks";

export function calloutFromQuote(blocks: JSONContent[]): JSONContent[] | null {
  const [first, ...rest] = blocks;
  const [firstText, ...others] = first?.content ?? [];
  if (first?.type !== "paragraph" || firstText?.type !== "text") return null;
  const marker = readMarker(firstText.text ?? "");
  if (!marker) return null;
  const inline = marker.rest ? [{ ...firstText, text: marker.rest }, ...others] : others;
  const callout: JSONContent = { type: "callout", attrs: { icon: marker.icon }, ...(inline.length ? { content: inline } : {}) };
  return rest.length ? [callout, { type: "blockquote", content: rest }] : [callout];
}

export const CalloutMarkdown = Extension.create({
  name: "calloutMarkdown",
  priority: 101,
  markdownTokenName: "blockquote",

  parseMarkdown(token, helpers) {
    const parseBlocks = helpers.parseBlockChildren ?? helpers.parseChildren;
    const blocks = parseBlocks(token.tokens ?? []);
    const named = readNamedCallout(token.text ?? "");
    const callout = named ? namedCalloutBlocks(named, blocks) : calloutFromQuote(blocks);
    return callout ?? helpers.createNode("blockquote", undefined, blocks);
  },
});
