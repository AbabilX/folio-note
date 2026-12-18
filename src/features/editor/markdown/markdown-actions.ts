import type { Editor } from "@tiptap/react";
import { useToastStore } from "../../../stores/toast-store";
import { markdownFileName } from "./markdown-file-name";

function pageMarkdown(editor: Editor, title: string) {
  const body = editor.getMarkdown();
  return title.trim() ? `# ${title.trim()}\n\n${body}` : body;
}

export async function copyAsMarkdown(editor: Editor, title: string) {
  try {
    await navigator.clipboard.writeText(pageMarkdown(editor, title));
    useToastStore.getState().show("Copied as Markdown");
  } catch (error) {
    useToastStore.getState().show(`Could not copy: ${String(error)}`);
  }
}

export function exportMarkdown(editor: Editor, title: string) {
  const blob = new Blob([pageMarkdown(editor, title)], { type: "text/markdown;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = markdownFileName(title);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
