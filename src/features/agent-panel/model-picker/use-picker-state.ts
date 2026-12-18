import { useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { applyOption, resetAgentOptions, toggleWrites } from "../model/session-actions";
import { switchAgent } from "../model/session-lifecycle";
import { buildRows, stepIndex, type PickerRow } from "./picker-rows";
import { buildSideRows, hasSideOptions } from "./side-rows";

export interface EditAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ValueRow = Extract<PickerRow, { kind: "value" }>;
type AgentRow = Extract<PickerRow, { kind: "agent" }>;

const SIDE_SELECTABLE = ["value", "writes"];

export function usePickerState(close: () => void) {
  const agentId = useAgentPrefsStore((state) => state.agent);
  const allowWrites = useAgentPrefsStore((state) => state.allowWrites);
  const agents = useAgentStore((state) => state.agents);
  const session = useAgentStore((state) => state.session);
  const exited = useAgentStore((state) => state.exited);
  const running = useAgentStore((state) => state.running);
  const [query, setQuery] = useState("");
  const rows = useMemo(() => buildRows({ agents, agentId, session, query, exited }), [agents, agentId, session, query, exited]);
  const sideRows = useMemo(() => buildSideRows(session, allowWrites), [session, allowWrites]);
  const selectedIndex = rows.findIndex((row) => row.kind === "value" && row.selected);
  const [active, setActive] = useState(selectedIndex >= 0 ? selectedIndex : stepIndex(rows, -1, 1));
  const [editAnchor, setEditAnchor] = useState<EditAnchor | null>(null);
  const [sideIndex, setSideIndex] = useState(() => stepIndex(sideRows, -1, 1, SIDE_SELECTABLE));
  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<number, HTMLElement | null>>({});

  const activeRow = rows[active] ?? null;
  const canReset = hasSideOptions(session);

  function changeQuery(value: string) {
    setQuery(value);
    const next = buildRows({ agents, agentId, session, query: value, exited });
    setActive(stepIndex(next, -1, 1));
  }

  function chooseValue(row: ValueRow) {
    if (row.optionId && !row.selected) void applyOption(row.optionId, row.valueId);
    close();
  }

  function chooseAgent(row: AgentRow) {
    if (running) return;
    const status = agents.find((agent) => agent.id === row.agentId);
    void switchAgent(row.agentId);
    if (status && !status.ready && useAgentStore.getState().thread.messages.length > 0) {
      useAgentStore.getState().setSetupOpen(true);
    }
    close();
  }

  function openEdit(index: number) {
    const row = rows[index];
    const rowElement = rowRefs.current[index];
    const listElement = listRef.current;
    if (row?.kind !== "value" || !row.editable || !rowElement || !listElement) return;
    const rowRect = rowElement.getBoundingClientRect();
    const listRect = listElement.getBoundingClientRect();
    const current = sideRows.findIndex((item) => item.kind === "value" && item.selected);
    setActive(index);
    setSideIndex(current >= 0 ? current : stepIndex(sideRows, -1, 1, SIDE_SELECTABLE));
    setEditAnchor({ x: listRect.left, y: rowRect.top, width: listRect.width, height: rowRect.height });
  }

  function applySide(index: number) {
    const row = sideRows[index];
    if (!row) return;
    if (row.kind === "value") void applyOption(row.optionId, row.valueId);
    else if (row.kind === "writes") void toggleWrites(!row.on);
  }

  function resetRow() {
    void resetAgentOptions();
  }

  function openSetup() {
    close();
    useAgentStore.getState().setSetupOpen(true);
  }

  function keyInSide(event: KeyboardEvent) {
    if (event.key === "Escape" || event.key === "ArrowLeft") setEditAnchor(null);
    else if (event.key === "ArrowDown") setSideIndex(stepIndex(sideRows, sideIndex, 1, SIDE_SELECTABLE));
    else if (event.key === "ArrowUp") setSideIndex(stepIndex(sideRows, sideIndex, -1, SIDE_SELECTABLE));
    else if (event.key === "Enter") applySide(sideIndex);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (editAnchor) return keyInSide(event);
    const input = event.target as HTMLInputElement;
    const atEnd = typeof input.selectionStart === "number" ? input.selectionStart === input.value.length : true;
    const wantsEdit = event.key === "ArrowRight" ? atEnd : (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "e";
    if (event.key === "Escape") close();
    else if (event.key === "ArrowDown") setActive(stepIndex(rows, active, 1));
    else if (event.key === "ArrowUp") setActive(stepIndex(rows, active, -1));
    else if (event.key === "Enter" && activeRow?.kind === "value") chooseValue(activeRow);
    else if (event.key === "Enter" && activeRow?.kind === "agent") chooseAgent(activeRow);
    else if (wantsEdit) openEdit(active);
    else return;
    event.preventDefault();
  }

  return {
    rows, sideRows, query, active, canReset, editAnchor, sideIndex, listRef, rowRefs,
    changeQuery, setActive, chooseValue, chooseAgent, openEdit, resetRow, applySide, setSideIndex,
    openSetup, onKeyDown,
  };
}
