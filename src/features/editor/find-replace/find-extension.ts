import { Extension } from "@tiptap/react";
import { createFindPlugin } from "./find-plugin";

export const FindInPage = Extension.create({
  name: "findInPage",

  addProseMirrorPlugins() {
    return [createFindPlugin()];
  },
});
