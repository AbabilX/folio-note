import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { EFFORTS } from "../model/agents";
import { effortFor } from "../model/effort";
import { buildRows, moveInList, stepIndex, type PickerRow } from "./picker-rows";

export interface EditAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ModelRow = Extract<PickerRow, { kind: "model" }>;

export function usePickerState(close: () => void) {
  const prefs = useAgentPrefsStore();
  const found = useAgentStore((state) => state.found);
  const [query, setQuery] = useState("");
  const rows = useMemo(() => buildRows({ found, query, prefs }), [found, query, prefs]);
  const selectedIndex = rows.findIndex((row) => row.kind === "model" && row.selected);
  const [active, setActive] = useState(selectedIndex);
  const [editAnchor, setEditAnchor] = useState<EditAnchor | null>(null);
  const [sideIndex, setSideIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<number, HTMLElement | null>>({});

  const activeRow = rows[active]?.kind === "model" ? (rows[active] as ModelRow) : null;
  const sideCount = EFFORTS.length + 1;

  function changeQuery(value: string) {
    setQuery(value);
    setActive(stepIndex(buildRows({ found, query: value, prefs }), -1, 1));
  }

  function choose(row: ModelRow) {
    prefs.selectModel(row.agentId, row.modelId);
    close();
  }

  function openEdit(index: number) {
    const row = rows[index];
    const rowElement = rowRefs.current[index];
    const listElement = listRef.current;
    if (row?.kind !== "model" || !row.editable || !rowElement || !listElement) return;
    const rowRect = rowElement.getBoundingClientRect();
    const listRect = listElement.getBoundingClientRect();
    const current = EFFORTS.findIndex((effort) => effort.id === effortFor(prefs, row.agentId, row.modelId));
    setActive(index);
    setSideIndex(Math.max(0, current));
    setEditAnchor({ x: listRect.left, y: rowRect.top, width: listRect.width, height: rowRect.height });
  }

  function applySide(index: number) {
    if (index < EFFORTS.length && activeRow) {
      prefs.setModelEffort(activeRow.agentId, activeRow.modelId, EFFORTS[index].id);
      return;
    }
    prefs.setAllowWrites(!prefs.allowWrites);
  }

  function resetRow(row: ModelRow) {
    prefs.setModelEffort(row.agentId, row.modelId, "medium");
  }

  function keyInSide(event: KeyboardEvent) {
    if (event.key === "Escape" || event.key === "ArrowLeft") setEditAnchor(null);
    else if (event.key === "ArrowDown") setSideIndex(moveInList(sideCount, sideIndex, 1));
    else if (event.key === "ArrowUp") setSideIndex(moveInList(sideCount, sideIndex, -1));
    else if (event.key === "Enter") applySide(sideIndex);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (editAnchor) return keyInSide(event);
    const input = event.target as HTMLInputElement;
    const wantsEdit = event.key === "ArrowRight" ? input.selectionStart === input.value.length : (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "e";
    if (event.key === "Escape") close();
    else if (event.key === "ArrowDown") setActive(stepIndex(rows, active, 1));
    else if (event.key === "ArrowUp") setActive(stepIndex(rows, active, -1));
    else if (event.key === "Enter" && activeRow) choose(activeRow);
    else if (wantsEdit) openEdit(active);
    else return;
    event.preventDefault();
  }

  return {
    prefs, rows, query, active, activeRow, editAnchor, sideIndex, listRef, rowRefs,
    changeQuery, setActive, choose, openEdit, resetRow, applySide, setSideIndex,
    closeEdit: () => setEditAnchor(null), onKeyDown,
  };
}
