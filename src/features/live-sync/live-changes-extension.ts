import { Extension } from "@tiptap/react";
import { liveChangesPlugin } from "./live-changes-plugin";

export const LiveChanges = Extension.create({
  name: "liveChanges",
  addProseMirrorPlugins() {
    return [liveChangesPlugin()];
  },
});
