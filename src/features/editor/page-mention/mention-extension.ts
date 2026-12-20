import { Extension, type Editor } from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { insertMention } from "./insert-mention";
import { mentionKeysPlugin } from "./mention-keys-plugin";
import { mentionCandidates } from "./mention-pages";
import { useMentionStore } from "./mention-store";
import { mentionViewPlugin } from "./mention-view-plugin";

interface Trigger {
  name: string;
  char: string;
  wiki: boolean;
}

const AT_TRIGGER: Trigger = { name: "pageMentionSuggestion", char: "@", wiki: false };
const WIKI_TRIGGER: Trigger = { name: "pageWikiSuggestion", char: "[[", wiki: true };

function suggestionFor(editor: Editor, trigger: Trigger) {
  const showMenu = (props: { items: TreeNode[]; clientRect?: (() => DOMRect | null) | null; command: (page: TreeNode) => void }) =>
    useMentionStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, editor);
  return Suggestion<TreeNode, TreeNode>({
    pluginKey: new PluginKey(trigger.name),
    editor,
    char: trigger.char,
    allowSpaces: trigger.wiki,
    allowedPrefixes: trigger.wiki ? null : [" "],
    items: ({ query }) => mentionCandidates(useTreeStore.getState().nodes, query),
    allow: ({ editor: current, state, range }) =>
      !current.isActive("codeBlock") && !current.isActive("code") && !(trigger.wiki && state.doc.textBetween(range.from, range.to).includes("]")),
    command: ({ editor: current, range, props }) => insertMention(current, range, props),
    render: () => ({
      onStart: showMenu,
      onUpdate: showMenu,
      onExit: () => useMentionStore.getState().hide(),
      onKeyDown: ({ event }) => useMentionStore.getState().handleKey(event.key),
    }),
  });
}

export const PageMention = Extension.create({
  name: "pageMention",

  addProseMirrorPlugins() {
    return [mentionViewPlugin(), mentionKeysPlugin(), suggestionFor(this.editor, AT_TRIGGER), suggestionFor(this.editor, WIKI_TRIGGER)];
  },
});
