import type { Editor } from "@tiptap/core";
import { localDate } from "../../daily-note/model/local-clock";
import { dateRanges } from "../date-chip/date-view-plugin";
import { insertDate } from "../date-chip/insert-date";
import { openFromChip } from "../date-chip/open-date-menu";

export function insertDateAndPick(editor: Editor) {
  const { from } = editor.state.selection;
  insertDate(editor, { from, to: from }, localDate(new Date()));
  const { view } = editor;
  const isWritten = dateRanges(editor.state).some((range) => range.from === from);
  const chips = isWritten ? Array.from(view.dom.querySelectorAll<HTMLElement>(".date-chip")) : [];
  const chip = chips.find((element) => view.posAtDOM(element, 0) === from);
  if (chip) openFromChip(view, chip);
}
