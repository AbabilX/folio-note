import { Extension } from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { insertMention } from "./insert-mention";
import { mentionKeysPlugin } from "./mention-keys-plugin";
import { mentionCandidates } from "./mention-pages";
import { useMentionStore } from "./mention-store";
import { mentionViewPlugin } from "./mention-view-plugin";

export const PageMention = Extension.create({
  name: "pageMention",

  addProseMirrorPlugins() {
    const owner = this.editor;
    const showMenu = (props: { items: TreeNode[]; clientRect?: (() => DOMRect | null) | null; command: (page: TreeNode) => void }) =>
      useMentionStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, owner);
    return [
      mentionViewPlugin(),
      mentionKeysPlugin(),
      Suggestion<TreeNode, TreeNode>({
        pluginKey: new PluginKey("pageMentionSuggestion"),
        editor: this.editor,
        char: "@",
        items: ({ query }) => mentionCandidates(useTreeStore.getState().nodes, query),
        allow: ({ editor }) => !editor.isActive("codeBlock") && !editor.isActive("code"),
        command: ({ editor, range, props }) => insertMention(editor, range, props),
        render: () => ({
          onStart: showMenu,
          onUpdate: showMenu,
          onExit: () => useMentionStore.getState().hide(),
          onKeyDown: ({ event }) => useMentionStore.getState().handleKey(event.key),
        }),
      }),
    ];
  },
});
