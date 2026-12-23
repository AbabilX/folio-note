import { Extension } from "@tiptap/react";
import { dateKeysPlugin } from "./date-keys-plugin";
import { useDateMenuStore } from "./date-menu-store";
import { dateViewPlugin } from "./date-view-plugin";
import { openFromChip } from "./open-date-menu";
import "./date-chip.css";

export const DateChip = Extension.create({
  name: "dateChip",

  addProseMirrorPlugins() {
    return [dateViewPlugin(openFromChip), dateKeysPlugin()];
  },

  onDestroy() {
    useDateMenuStore.getState().close();
  },
});
