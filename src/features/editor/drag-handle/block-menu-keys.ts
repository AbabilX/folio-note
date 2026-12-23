import { blockCommandFor, type BlockCommand } from "../block-selection/block-commands";

const EDITS = ["duplicate", "delete", "move-up", "move-down"] as const satisfies BlockCommand[];

export type MenuKey = "next" | "previous" | "close" | (typeof EDITS)[number];

const WALKING_KEYS: Partial<Record<BlockCommand, MenuKey>> = {
  down: "next",
  "text-end": "next",
  indent: "next",
  up: "previous",
  "text-start": "previous",
  outdent: "previous",
  outer: "close",
};

export function menuKey(event: KeyboardEvent, editable: boolean, mac: boolean): MenuKey | null {
  const command = blockCommandFor(event, mac);
  if (!command || event.key === "Enter") return null;
  const edit = EDITS.find((name) => name === command);
  if (edit) return editable ? edit : null;
  return WALKING_KEYS[command] ?? null;
}

export function focusNextButton(menu: HTMLElement, step: 1 | -1) {
  const buttons = [...menu.querySelectorAll<HTMLButtonElement>("button")];
  const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
  const next = current < 0 && step < 0 ? buttons.length - 1 : (current + step + buttons.length) % buttons.length;
  buttons[next]?.focus();
}
