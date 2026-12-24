import { Extension } from "@tiptap/core";
import { databaseBlockKeysPlugin } from "./database-block-keys";
import { databaseBlockPlugin } from "./database-block-plugin";
import "./database-block.css";

export const DatabaseBlock = Extension.create({
  name: "databaseBlock",

  addProseMirrorPlugins() {
    return [databaseBlockPlugin(this.editor), databaseBlockKeysPlugin()];
  },
});
