import { Extension } from "@tiptap/core";
import { dateViewPlugin } from "../../features/editor/date-chip/date-view-plugin";
import "../../features/editor/date-chip/date-chip.css";

/** Folio's date chips without the calendar that changes them. */
export const ReadOnlyDates = Extension.create({
  name: "dateChip",
  addProseMirrorPlugins() {
    return [dateViewPlugin(() => {})];
  },
});
