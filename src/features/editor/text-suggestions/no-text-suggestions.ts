import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

export const TEXT_SUGGESTIONS_OFF = { writingsuggestions: "false", autocorrect: "off" };

export const NoTextSuggestions = Extension.create({
  name: "noTextSuggestions",

  addProseMirrorPlugins() {
    return [new Plugin({ key: new PluginKey("noTextSuggestions"), props: { attributes: TEXT_SUGGESTIONS_OFF } })];
  },
});
