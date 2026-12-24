import { Extension } from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";
import { withoutLeftoverSlash } from "./leftover-slash";
import { filterSlashItems, keepsSlashMenuOpen, type SlashItem } from "./slash-items";
import { runSlashItem } from "./slash-commands";
import { useSlashStore } from "./slash-store";

interface SlashOptions {
  pickFile: (accept: string) => void;
  pageId: number | null;
}

export const SlashCommand = Extension.create<SlashOptions>({
  name: "slashCommand",

  addOptions() {
    return { pickFile: () => {}, pageId: null };
  },

  addProseMirrorPlugins() {
    const pickFile = (accept: string) => this.options.pickFile(accept);
    const { pageId } = this.options;
    const owner = this.editor;
    return [
      Suggestion<SlashItem, SlashItem>({
        pluginKey: new PluginKey("slashCommand"),
        editor: this.editor,
        char: "/",
        allowSpaces: true,
        shouldShow: ({ query }) => keepsSlashMenuOpen(query),
        items: ({ query }) => filterSlashItems(query),
        allow: ({ editor }) => !editor.isActive("codeBlock"),
        command: ({ editor, range, props }) => runSlashItem(editor, range, props.id, pickFile, pageId),
        render: () => ({
          onStart: (props) => useSlashStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, owner, props.query),
          onUpdate: (props) => useSlashStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, owner, props.query),
          onExit: () => useSlashStore.getState().hide(),
          onKeyDown: ({ event, view, range }) => {
            const cleaned = event.key === "Escape" && withoutLeftoverSlash(view.state, range, useSlashStore.getState().openedByPlus);
            if (cleaned) view.dispatch(cleaned);
            return useSlashStore.getState().handleKey(event.key);
          },
        }),
      }),
    ];
  },
});
