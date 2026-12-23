import { Extension } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import { blockAttributes, blockDomEvents } from "./block-dom-events";
import { handleLockedKey, handlePickedKey, handleTextKey } from "./block-keys";
import { blockSelectionPlugin } from "./block-selection-plugin";
import { copyBlocks, cutBlocks, handleBlockPaste } from "./copy-blocks";
import "./block-selection.css";

const BlockSelectionFromText = Extension.create({
  name: "blockSelectionFromText",

  addProseMirrorPlugins() {
    return [new Plugin({ props: { handleKeyDown: handleTextKey } })];
  },
});

export const BlockSelection = Extension.create({
  name: "blockSelection",
  priority: 1000,

  addExtensions() {
    return [BlockSelectionFromText];
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      blockSelectionPlugin({
        attributes: (state) => blockAttributes(state, editor.isEditable),
        handleKeyDown: handlePickedKey,
        handlePaste: handleBlockPaste,
        handleDOMEvents: {
          ...blockDomEvents,
          keydown: handleLockedKey,
          copy: (view, event) => copyBlocks(editor, view, event),
          cut: (view, event) => cutBlocks(editor, view, event),
        },
      }),
    ];
  },
});
