import type { PaneName } from "./drop-plan";

export interface HeaderTarget {
  pane: PaneName;
  key: string | null;
}

interface HeaderInput {
  split: boolean;
  focused: PaneName;
  sideActiveKey: string | null;
}

const MAIN_TARGET: HeaderTarget = { pane: "main", key: null };

export function headerTarget({ split, focused, sideActiveKey }: HeaderInput): HeaderTarget | null {
  if (!split) return null;
  if (focused === "side" && sideActiveKey) return { pane: "side", key: sideActiveKey };
  return MAIN_TARGET;
}

export function ownsHeader(target: HeaderTarget | null, pane: PaneName, key: string | null): boolean {
  if (!target || target.pane !== pane) return false;
  return pane === "main" || target.key === key;
}
