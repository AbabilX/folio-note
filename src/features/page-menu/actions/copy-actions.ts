import type { Editor } from "@tiptap/react";
import type { TreeNode } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { pageLink } from "../model/page-link";

function toast(message: string) {
  useToastStore.getState().show(message);
}

async function copyText(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast(done);
  } catch (error) {
    toast(`Could not copy: ${String(error)}`);
  }
}

export function pageMarkdown(editor: Editor, title: string): string {
  const body = editor.getMarkdown();
  return title.trim() ? `# ${title.trim()}\n\n${body}` : body;
}

export function aiText(markdown: string, pageId: number): string {
  return `${markdown.trimEnd()}\n\n---\nCairn page id: ${pageId}. An MCP agent can read it with read_page ${pageId}.\n`;
}

export function copyLink(node: TreeNode) {
  return copyText(pageLink(node.id), "Link copied");
}

export function copyContents(node: TreeNode, editor?: Editor) {
  if (!editor) return toast("Open the page to copy its contents");
  return copyText(pageMarkdown(editor, node.title), "Page copied as Markdown");
}

export function copyForAi(node: TreeNode, editor?: Editor) {
  if (!editor) return toast("Open the page to copy it for AI");
  return copyText(aiText(pageMarkdown(editor, node.title), node.id), "Copied for AI");
}

export function exportMarkdown(node: TreeNode, editor?: Editor) {
  if (!editor) return toast("Open the page to export it");
  return copyText(
    pageMarkdown(editor, node.title),
    "Markdown copied. Cairn has no save dialog yet, so paste it into a .md file.",
  );
}
