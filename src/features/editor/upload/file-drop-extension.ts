import { Extension } from "@tiptap/react";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { insertFiles } from "./insert-files";

export const FileDrop = Extension.create({
  name: "fileDrop",

  addProseMirrorPlugins() {
    const editor = this.editor;
    return [
      new Plugin({
        key: new PluginKey("fileDrop"),
        props: {
          handlePaste(_view, event) {
            const files = Array.from(event.clipboardData?.files ?? []);
            if (files.length === 0) return false;
            insertFiles(editor, files);
            return true;
          },
          handleDrop(view, event, _slice, moved) {
            const files = Array.from(event.dataTransfer?.files ?? []);
            if (moved || files.length === 0) return false;
            event.preventDefault();
            const dropPoint = view.posAtCoords({ left: event.clientX, top: event.clientY });
            insertFiles(editor, files, dropPoint?.pos);
            return true;
          },
        },
      }),
    ];
  },
});
