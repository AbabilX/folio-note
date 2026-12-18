import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { HandleView } from "./handle-view";
import "./drag-handle.css";

export const BlockDragHandle = Extension.create({
  name: "blockDragHandle",

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [new Plugin({ key: new PluginKey("blockDragHandle"), view: (view) => new HandleView(view, editor) })];
  },
});
