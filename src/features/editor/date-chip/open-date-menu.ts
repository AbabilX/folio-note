import type { EditorView } from "@tiptap/pm/view";
import { useDateMenuStore } from "./date-menu-store";
import type { DateRange } from "./date-ranges";
import { dateRanges } from "./date-view-plugin";

export function openDateMenu(view: EditorView, range: DateRange, chip: Element) {
  if (!view.editable) return;
  useDateMenuStore.getState().open({ view, range, rect: chip.getBoundingClientRect() });
}

export function openFromChip(view: EditorView, chip: HTMLElement) {
  const position = view.posAtDOM(chip, 0);
  const range = dateRanges(view.state).find((found) => found.from === position);
  if (range) openDateMenu(view, range, chip);
}

export function openBesideCursor(view: EditorView): boolean {
  const { selection } = view.state;
  if (!view.editable || !selection.empty) return false;
  const range = dateRanges(view.state).find((found) => found.from <= selection.from && selection.from <= found.to);
  const chips = Array.from(view.dom.querySelectorAll<HTMLElement>(".date-chip"));
  const chip = range && chips.find((element) => view.posAtDOM(element, 0) === range.from);
  if (!range || !chip) return false;
  openDateMenu(view, range, chip);
  return true;
}
