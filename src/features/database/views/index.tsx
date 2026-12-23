import type { ComponentType } from "react";
import type { ViewKind } from "../../../lib/types";
import { TableView } from "../table";
import { BoardView } from "./board-view";
import { CalendarView } from "./calendar-view";
import { GalleryView } from "./gallery-view";
import { ListView } from "./list-view";
import type { DatabaseViewProps } from "./view-props";

export const VIEWS: Record<ViewKind, ComponentType<DatabaseViewProps>> = {
  table: TableView,
  board: BoardView,
  calendar: CalendarView,
  gallery: GalleryView,
  list: ListView,
};
