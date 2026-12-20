import { Extension } from "@tiptap/react";
import { PluginKey } from "@tiptap/pm/state";
import Suggestion from "@tiptap/suggestion";
import { filterSlashItems, keepsSlashMenuOpen, type SlashItem } from "./slash-items";
import { runSlashItem } from "./slash-commands";
import { useSlashStore } from "./slash-store";

interface SlashOptions {
  pickFile: (accept: string) => void;
}

export const SlashCommand = Extension.create<SlashOptions>({
  name: "slashCommand",

  addOptions() {
    return { pickFile: () => {} };
  },

  addProseMirrorPlugins() {
    const pickFile = (accept: string) => this.options.pickFile(accept);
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
        command: ({ editor, range, props }) => runSlashItem(editor, range, props.id, pickFile),
        render: () => ({
          onStart: (props) => useSlashStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, owner),
          onUpdate: (props) => useSlashStore.getState().show(props.items, props.clientRect?.() ?? null, props.command, owner),
          onExit: () => useSlashStore.getState().hide(),
          onKeyDown: ({ event }) => useSlashStore.getState().handleKey(event.key),
        }),
      }),
    ];
  },
});
