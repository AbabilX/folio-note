import { Extension, type Editor } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import Suggestion, { type SuggestionProps } from "@tiptap/suggestion";
import { closingColonTransaction } from "./closing-colon";
import { emojiAllowedAt, isEmojiQuery } from "./emoji-rules";
import { useEmojiStore } from "./emoji-store";
import { readRecent, rememberEmoji } from "./recent-emoji";
import { searchEmoji, type EmojiChoice } from "./search-emoji";

export const emojiPluginKey = new PluginKey("emojiSuggestion");

type MenuProps = SuggestionProps<EmojiChoice, EmojiChoice>;

export function emojiSuggestionPlugin(editor: Editor) {
  const showMenu = (props: MenuProps) => useEmojiStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, editor);
  return Suggestion<EmojiChoice, EmojiChoice>({
    pluginKey: emojiPluginKey,
    editor,
    char: ":",
    allowedPrefixes: null,
    items: ({ query }) => searchEmoji(query, readRecent()),
    allow: ({ state, range }) => {
      const query = state.doc.textBetween(range.from + 1, range.to);
      return isEmojiQuery(query) && emojiAllowedAt(state, range.from, range.to) && searchEmoji(query, []).length > 0;
    },
    command: ({ editor: current, range, props }) => {
      rememberEmoji(props.emoji);
      current.view.dispatch(current.state.tr.insertText(props.emoji, range.from, range.to));
      current.view.focus();
    },
    render: () => ({
      onStart: showMenu,
      onUpdate: showMenu,
      onExit: () => useEmojiStore.getState().hide(),
      onKeyDown: ({ event }) => useEmojiStore.getState().handleKey(event.key),
    }),
  });
}

function handleTextInput(view: EditorView, from: number, to: number, text: string): boolean {
  const found = closingColonTransaction(view.state, from, to, text, readRecent());
  if (!found || emojiPluginKey.getState(view.state)?.dismissedRange?.from === found.colon) return false;
  rememberEmoji(found.emoji);
  view.dispatch(found.transaction);
  return true;
}

export const EmojiSuggestion = Extension.create({
  name: "emojiSuggestion",

  addProseMirrorPlugins() {
    return [new Plugin({ props: { handleTextInput } }), emojiSuggestionPlugin(this.editor)];
  },
});
