import type { FieldRef } from "../model/field-ref";

export interface CellEdit {
  rowId: number;
  ref: FieldRef;
  before: string | null;
  after: string | null;
}

const LIMIT = 100;

export function createEditHistory() {
  let done: CellEdit[][] = [];
  let undone: CellEdit[][] = [];

  function push(step: CellEdit[]) {
    done = [...done, step].slice(-LIMIT);
    undone = [];
  }

  function undo(): CellEdit[] | null {
    const step = done.pop();
    if (!step) return null;
    undone.push(step);
    return [...step];
  }

  function redo(): CellEdit[] | null {
    const step = undone.pop();
    if (!step) return null;
    done.push(step);
    return step;
  }

  function discard(edit: CellEdit) {
    const place = done.findIndex((step) => step.includes(edit));
    const later = place < 0 ? [] : done.slice(place + 1).flat();
    const next = later.find((other) => other.rowId === edit.rowId && other.ref === edit.ref);
    if (next && next.before === edit.after) next.before = edit.before;
    const without = (steps: CellEdit[][]) => steps.map((step) => step.filter((other) => other !== edit)).filter((step) => step.length > 0);
    done = without(done);
    undone = without(undone);
  }

  return { push, undo, redo, discard, canUndo: () => done.length > 0, canRedo: () => undone.length > 0 };
}
