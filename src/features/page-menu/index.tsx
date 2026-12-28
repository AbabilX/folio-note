import { HistoryModal } from "./history/history-modal";
import { ShareLayer } from "../share";
import { MovePicker } from "./move-picker/move-picker";
import { useMenuShortcuts } from "./shortcuts/use-menu-shortcuts";
import "./page-menu.css";

export { PageMenu } from "./menu/page-menu";
export { MenuRow, MenuLine } from "./menu/menu-row";
export type { MenuPoint } from "./menu/menu-frame";
export { TrashButton } from "./trash/trash-button";
export { openBeside } from "./actions/open-actions";
export { pageIdFromLink } from "./model/page-link";

export function PageMenuLayer() {
  useMenuShortcuts();
  return (
    <>
      <MovePicker />
      <HistoryModal />
      <ShareLayer />
    </>
  );
}
