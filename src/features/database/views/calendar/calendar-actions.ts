import type { useRowMenu } from "../shared/use-row-menu";
import type { CalendarDragging } from "./use-calendar-drag";

export interface CalendarActions {
  canEdit: boolean;
  canAdd: boolean;
  dragging: CalendarDragging;
  openMenu: ReturnType<typeof useRowMenu>["openMenu"];
  shiftDay: (rowId: number, day: string, key: string) => boolean;
  addOn: (day: string) => void;
}
