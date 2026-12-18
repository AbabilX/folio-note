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

export { NodeIcon } from "../node-icon";
