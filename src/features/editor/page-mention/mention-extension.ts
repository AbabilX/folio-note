import { Extension, type Editor } from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";
import { useTreeStore } from "../../../stores/tree-store";
import { localDate } from "../../daily-note/model/local-clock";
import { atMenuItems, blocksAtMenu, type AtMenuItem } from "../date-chip/date-items";
import { dateRanges } from "../date-chip/date-view-plugin";
import { insertDate } from "../date-chip/insert-date";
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
  const showMenu = (props: { items: AtMenuItem[]; clientRect?: (() => DOMRect | null) | null; command: (item: AtMenuItem) => void }) =>
    useMentionStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, editor);
  return Suggestion<AtMenuItem, AtMenuItem>({
    pluginKey: new PluginKey(trigger.name),
    editor,
    char: trigger.char,
    allowSpaces: true,
    allowedPrefixes: trigger.wiki ? null : [" "],
    items: ({ query }) => {
      const { nodes } = useTreeStore.getState();
      return trigger.wiki ? mentionCandidates(nodes, query) : atMenuItems(nodes, query, localDate(new Date()));
    },
    allow: ({ editor: current, state, range }) => {
      if (current.isActive("codeBlock") || current.isActive("code")) return false;
      const typed = state.doc.textBetween(range.from, range.to);
      if (trigger.wiki) return !typed.includes("]");
      const isChip = dateRanges(state).some((found) => found.from === range.from && found.to === range.to);
      return !isChip && !blocksAtMenu(typed.slice(trigger.char.length), localDate(new Date()));
    },
    command: ({ editor: current, range, props }) => (props.date ? insertDate(current, range, props.date) : insertMention(current, range, props)),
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
