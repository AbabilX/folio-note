import { Calendar03Icon, KanbanIcon, LayoutGridIcon, ListViewIcon, Table01Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import type { ViewKind } from "../../../lib/types";

export const VIEW_ICONS: Record<ViewKind, IconSvgElement> = {
  table: Table01Icon,
  board: KanbanIcon,
  calendar: Calendar03Icon,
  gallery: LayoutGridIcon,
  list: ListViewIcon,
};
