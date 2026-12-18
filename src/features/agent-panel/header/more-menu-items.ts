import { ArrowExpand01Icon, ArrowShrink01Icon, Cancel01Icon, Clock01Icon, Settings01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { ShortcutActionId } from "../../../lib/shortcuts/actions";

export type MoreMenuId = "history" | "setup" | "wide" | "close";

export interface MoreMenuItem {
  id: MoreMenuId;
  label: string;
  icon: IconSvgElement;
  shortcutId?: ShortcutActionId;
}

export function moreMenuItems(wide: boolean): MoreMenuItem[] {
  return [
    { id: "history", label: "Past threads", icon: Clock01Icon },
    { id: "setup", label: "Agent setup", icon: Settings01Icon },
    { id: "wide", label: wide ? "Make narrow" : "Make wide", icon: wide ? ArrowShrink01Icon : ArrowExpand01Icon },
    { id: "close", label: "Hide panel", icon: Cancel01Icon, shortcutId: "toggle-agent-panel" },
  ];
}

export function stepIndex(current: number, count: number, direction: 1 | -1) {
  return (current + direction + count) % count;
}
