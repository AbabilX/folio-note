import type { JSONContent } from "@tiptap/react";

const LEAKED_TAG = /<\/?(?:u|mark|span|strong|em|b|i)(?:\s[^>]*)?>/g;

function markKey(mark: { type: string; attrs?: Record<string, unknown> }): string {
  return mark.attrs && Object.keys(mark.attrs).length > 0 ? `${mark.type}:${JSON.stringify(mark.attrs)}` : mark.type;
}

function collectRuns(nodes: JSONContent[], runs: string[][]): void {
  nodes.forEach((node) => {
    if (node.type === "text") {
      const marks = (node.marks ?? []).map(markKey).sort().join("+");
      const last = runs[runs.length - 1];
      if (last && last[1] === marks) last[0] += node.text ?? "";
      else runs.push([node.text ?? "", marks]);
      return;
    }
    runs.push([`<${node.type}>`, ""]);
    collectRuns(node.content ?? [], runs);
  });
}

export function runsSignature(nodes: JSONContent[]): string {
  const runs: string[][] = [];
  collectRuns(nodes, runs);
  return JSON.stringify(runs);
}

function isCode(node: JSONContent): boolean {
  return node.type === "codeBlock" || (node.marks ?? []).some((mark) => mark.type === "code");
}

export function cleanLeakedTags(nodes: JSONContent[]): JSONContent[] {
  return nodes.map((node) => {
    if (isCode(node)) return node;
    if (node.type === "text") return { ...node, text: (node.text ?? "").replace(LEAKED_TAG, "") };
    return node.content ? { ...node, content: cleanLeakedTags(node.content) } : node;
  });
}

export function previewText(markdown: string): string {
  return markdown.replace(LEAKED_TAG, "");
}
