import { Calendar03Icon, KanbanIcon, LayoutGridIcon, ListViewIcon, LayoutTable01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { ViewKind } from "../../../lib/types";

export const VIEW_ICONS: Record<ViewKind, IconSvgElement> = {
  table: LayoutTable01Icon,
  board: KanbanIcon,
  calendar: Calendar03Icon,
  gallery: LayoutGridIcon,
  list: ListViewIcon,
};
