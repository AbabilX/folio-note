import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowLeft02Icon,
  ArrowRight01Icon,
  ArrowRight02Icon,
  BotIcon,
  Calendar03Icon,
  Cancel01Icon,
  ChartNetworkIcon,
  Delete02Icon,
  FilterHorizontalIcon,
  FolderAddIcon,
  MoreHorizontalIcon,
  PencilEdit01Icon,
  Search01Icon,
  Settings01Icon,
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
  arrowLeft: ArrowLeft02Icon,
  arrowRight: ArrowRight02Icon,
  filter: FilterHorizontalIcon,
  newPage: PencilEdit01Icon,
  agent: BotIcon,
  fileMap: ChartNetworkIcon,
  trash: Delete02Icon,
  calendar: Calendar03Icon,
  settings: Settings01Icon,
} satisfies Record<string, IconSvgElement>;

export type IconName = keyof typeof ICONS;

export function Icon({ name, size = 14 }: { name: IconName; size?: number }) {
  return <HugeiconsIcon icon={ICONS[name]} size={size} strokeWidth={name === "more" ? 2 : 1.6} aria-hidden="true" />;
}

export { NodeIcon } from "../node-icon";
