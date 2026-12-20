import { Extension } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { useSettingsStore } from "../../../stores/settings-store";
import { looksLikeMarkdown } from "./looks-like-markdown";
import { pastedMarkdown } from "./pasted-tasks";

export const MarkdownPaste = Extension.create({
  name: "markdownPaste",

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("markdownPaste"),
        props: {
          handlePaste(_view, event) {
            const text = event.clipboardData?.getData("text/plain") ?? "";
            if (!useSettingsStore.getState().smartPaste) return false;
            if (editor.isActive("codeBlock") || !looksLikeMarkdown(text)) return false;
            return editor.commands.insertContent(pastedMarkdown(text), { contentType: "markdown" });
          },
        },
      }),
    ];
  },
});
