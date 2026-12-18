import { Extension } from "@tiptap/react";
import { createTocPlugin } from "./toc-plugin";
import "./toc-block.css";

export const TableOfContents = Extension.create({
  name: "tableOfContents",

  addProseMirrorPlugins() {
    return [createTocPlugin()];
  },
});
