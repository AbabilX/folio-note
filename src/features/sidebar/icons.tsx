import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowRight01Icon,
  Cancel01Icon,
  FolderAddIcon,
  MoreHorizontalIcon,
  Search01Icon,
  SidebarLeftIcon,
  SquareLock01Icon,
} from "@hugeicons/core-free-icons";
import type { RowIcon } from "./tree-row/row-icon";

const ICONS = {
  plus: Add01Icon,
  folderPlus: FolderAddIcon,
  chevron: ArrowRight01Icon,
  more: MoreHorizontalIcon,
  search: Search01Icon,
  close: Cancel01Icon,
  lock: SquareLock01Icon,
  sidebar: SidebarLeftIcon,
} satisfies Record<string, IconSvgElement>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  return <HugeiconsIcon icon={ICONS[name]} size={size} strokeWidth={name === "more" ? 2 : 1.5} />;
}

export function NodeIcon({ icon }: { icon: RowIcon }) {
  if ("emoji" in icon) return <span className="sb-row-emoji">{icon.emoji}</span>;
  return <HugeiconsIcon icon={icon.icon} size={17} strokeWidth={1.5} />;
}
