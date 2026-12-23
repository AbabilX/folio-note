import type { Node as ProseMirrorNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, type EditorState } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";
import { localDate } from "../../daily-note/model/local-clock";
import { createDateChip } from "./date-chip-element";
import { dateLabel } from "./date-label";
import { findDateRanges, type DateRange } from "./date-ranges";

interface DateViewState {
  today: string;
  ranges: DateRange[];
  decorations: DecorationSet;
}

const DAY_CHECK_MS = 60_000;

export const dateViewKey = new PluginKey<DateViewState>("dateChipView");

function buildState(doc: ProseMirrorNode): DateViewState {
  const today = localDate(new Date());
  const ranges = findDateRanges(doc);
  const decorations = ranges.flatMap((range) => {
    const label = dateLabel(range.date, today);
    const overdue = range.inOpenTask && range.date < today;
    const key = `date:${range.date}:${label}:${overdue}`;
    return [
      Decoration.widget(range.from, () => createDateChip(label, range.date, overdue), { side: 1, key, ignoreSelection: true }),
      Decoration.inline(range.from, range.to, { class: "date-chip-source" }),
    ];
  });
  return { today, ranges, decorations: DecorationSet.create(doc, decorations) };
}

export function dateRanges(state: EditorState): DateRange[] {
  return dateViewKey.getState(state)?.ranges ?? [];
}

function watchDayChange(view: EditorView) {
  const timer = setInterval(() => {
    if (dateViewKey.getState(view.state)?.today === localDate(new Date())) return;
    view.dispatch(view.state.tr.setMeta(dateViewKey, true));
  }, DAY_CHECK_MS);
  return { destroy: () => clearInterval(timer) };
}

export function dateViewPlugin(onChipClick: (view: EditorView, chip: HTMLElement) => void) {
  const chipOf = (event: Event) => (event.target as HTMLElement).closest<HTMLElement>(".date-chip");
  return new Plugin<DateViewState>({
    key: dateViewKey,
    state: {
      init: (_, state) => buildState(state.doc),
      apply: (transaction, previous, _, next) => (transaction.docChanged || transaction.getMeta(dateViewKey) ? buildState(next.doc) : previous),
    },
    props: {
      decorations: (state) => dateViewKey.getState(state)?.decorations,
      handleDOMEvents: {
        mousedown: (_view, event) => {
          if (!chipOf(event)) return false;
          event.preventDefault();
          return true;
        },
        click: (view, event) => {
          const chip = chipOf(event);
          if (chip) onChipClick(view, chip);
          return chip !== null;
        },
      },
    },
    view: watchDayChange,
  });
}
