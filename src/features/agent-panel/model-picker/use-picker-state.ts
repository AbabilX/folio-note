import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { applyOption } from "../model/session-actions";
import { restartSession, switchAgent } from "../model/session-lifecycle";
import { buildRows, stepIndex, type PickerRow } from "./picker-rows";
import { buildSideRows, type SideRow } from "./side-rows";

export interface EditAnchor {
  x: number;
  y: number;
  width: number;
  height: number;
}

type ValueRow = Extract<PickerRow, { kind: "value" }>;
type AgentRow = Extract<PickerRow, { kind: "agent" }>;

const SIDE_SELECTABLE = ["value"];
const HOVER_OPEN_DELAY_MS = 110;
const HOVER_CLOSE_DELAY_MS = 160;

function sideRowsForValue(row: ValueRow | null, sessionSideRows: SideRow[]): SideRow[] {
  if (!row || !row.editable) return [];
  if (row.variants.length > 0) {
    return [
      { kind: "header", key: `header-${row.key}`, name: row.name },
      ...row.variants.map(
        (variant): SideRow => ({
          kind: "value",
          key: `${row.optionId}-${variant.id}`,
          optionId: row.optionId,
          valueId: variant.id,
          name: variant.label,
          selected: variant.selected,
        }),
      ),
    ];
  }
  return row.selected ? sessionSideRows : [];
}

export function usePickerState(close: () => void) {
  const agentId = useAgentPrefsStore((state) => state.agent);
  const agents = useAgentStore((state) => state.agents);
  const session = useAgentStore((state) => state.session);
  const exited = useAgentStore((state) => state.exited);
  const running = useAgentStore((state) => state.running);
  const starting = useAgentStore((state) => state.starting);

  const rows = useMemo(() => buildRows({ agents, agentId, session, query: "", exited }), [agents, agentId, session, exited]);
  const sessionSideRows = useMemo(() => buildSideRows(session), [session]);
  const selectedIndex = rows.findIndex((row) => row.kind === "value" && row.selected);

  const [active, setActive] = useState(selectedIndex >= 0 ? selectedIndex : stepIndex(rows, -1, 1));
  const [submenuRowIndex, setSubmenuRowIndex] = useState<number | null>(null);
  const [editAnchor, setEditAnchor] = useState<EditAnchor | null>(null);
  const [sideIndex, setSideIndex] = useState(-1);
  const [refreshing, setRefreshing] = useState(false);

  const listRef = useRef<HTMLDivElement>(null);
  const rowRefs = useRef<Record<number, HTMLElement | null>>({});
  const openTimerRef = useRef<number | null>(null);
  const closeTimerRef = useRef<number | null>(null);

  const activeRow = rows[active] ?? null;
  const submenuRow = submenuRowIndex !== null ? rows[submenuRowIndex] : null;
  const sideRows = useMemo(
    () => sideRowsForValue(submenuRow?.kind === "value" ? submenuRow : null, sessionSideRows),
    [submenuRow, sessionSideRows],
  );

  function clearHoverTimers() {
    if (openTimerRef.current !== null) {
      window.clearTimeout(openTimerRef.current);
      openTimerRef.current = null;
    }
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  useEffect(() => () => clearHoverTimers(), []);

  function closeSubmenu() {
    clearHoverTimers();
    setSubmenuRowIndex(null);
    setEditAnchor(null);
  }

  function openSubmenu(index: number) {
    const row = rows[index];
    const rowElement = rowRefs.current[index];
    const listElement = listRef.current;
    if (row?.kind !== "value" || !row.editable || !rowElement || !listElement) {
      closeSubmenu();
      return;
    }
    const items = sideRowsForValue(row, sessionSideRows);
    if (items.length === 0) {
      closeSubmenu();
      return;
    }
    const rowRect = rowElement.getBoundingClientRect();
    const listRect = listElement.getBoundingClientRect();
    const current = items.findIndex((item) => item.kind === "value" && item.selected);
    setActive(index);
    setSubmenuRowIndex(index);
    setSideIndex(current >= 0 ? current : stepIndex(items, -1, 1, SIDE_SELECTABLE));
    setEditAnchor({ x: listRect.left, y: rowRect.top, width: listRect.width, height: rowRect.height });
  }

  function hoverRow(index: number) {
    if (index !== active) setActive(index);
    clearHoverTimers();
    const row = rows[index];
    if (row?.kind === "value" && row.editable) {
      if (submenuRowIndex === index && editAnchor) return;
      openTimerRef.current = window.setTimeout(() => {
        openTimerRef.current = null;
        openSubmenu(index);
      }, HOVER_OPEN_DELAY_MS);
    } else if (editAnchor) {
      closeTimerRef.current = window.setTimeout(() => {
        closeTimerRef.current = null;
        setSubmenuRowIndex(null);
        setEditAnchor(null);
      }, HOVER_CLOSE_DELAY_MS);
    }
  }

  function enterSidePopover() {
    clearHoverTimers();
  }

  function chooseValue(row: ValueRow, index: number) {
    if (row.optionId && row.valueId && !row.selected) {
      void applyOption(row.optionId, row.valueId);
      close();
      return;
    }
    if (row.editable) {
      openSubmenu(index);
      return;
    }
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

  function applySide(index: number) {
    const row = sideRows[index];
    if (row?.kind !== "value") return;
    void applyOption(row.optionId, row.valueId);
    close();
  }

  async function refreshModels() {
    if (running || starting || refreshing) return;
    setRefreshing(true);
    try {
      await useAgentStore.getState().loadAgents();
      await restartSession();
    } finally {
      setRefreshing(false);
    }
  }

  function openSetup() {
    close();
    useAgentStore.getState().setSetupOpen(true);
  }

  function keyInSide(event: KeyboardEvent) {
    if (event.key === "Escape" || event.key === "ArrowLeft") closeSubmenu();
    else if (event.key === "ArrowDown") setSideIndex(stepIndex(sideRows, sideIndex, 1, SIDE_SELECTABLE));
    else if (event.key === "ArrowUp") setSideIndex(stepIndex(sideRows, sideIndex, -1, SIDE_SELECTABLE));
    else if (event.key === "Enter") applySide(sideIndex);
    else return;
    event.preventDefault();
    event.stopPropagation();
  }

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (editAnchor) return keyInSide(event);
    if (event.key === "Escape") close();
    else if (event.key === "ArrowDown") setActive(stepIndex(rows, active, 1));
    else if (event.key === "ArrowUp") setActive(stepIndex(rows, active, -1));
    else if (event.key === "Enter" && activeRow?.kind === "value") chooseValue(activeRow, active);
    else if (event.key === "Enter" && activeRow?.kind === "agent") chooseAgent(activeRow);
    else if (event.key === "ArrowRight") openSubmenu(active);
    else return;
    event.preventDefault();
  }

  return {
    rows,
    sideRows,
    active,
    submenuRowIndex,
    editAnchor,
    sideIndex,
    refreshing,
    canRefresh: !running && !starting && !refreshing,
    listRef,
    rowRefs,
    hoverRow,
    enterSidePopover,
    chooseValue,
    chooseAgent,
    openSubmenu,
    applySide,
    setSideIndex,
    refreshModels,
    openSetup,
    onKeyDown,
  };
}
