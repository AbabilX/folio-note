import { useState, type MouseEvent } from "react";
import type { PopupAnchor } from "../../../../lib/popup-position/place-popup";
import type { DatabaseRow } from "../../../../lib/types";
import { RowMenu } from "../../rows/row-menu";

export function useRowMenu(databaseId: number, rows: DatabaseRow[]) {
  const [menu, setMenu] = useState<{ rowId: number; at: PopupAnchor } | null>(null);
  const row = menu && rows.find(({ node }) => node.id === menu.rowId);

  function openMenu(event: MouseEvent, rowId: number) {
    event.preventDefault();
    event.stopPropagation();
    const box = event.currentTarget.getBoundingClientRect();
    setMenu({ rowId, at: event.clientX ? { x: event.clientX, y: event.clientY } : { x: box.left, y: box.top, height: box.height } });
  }

  const rowMenu = menu && row && <RowMenu key={menu.rowId} databaseId={databaseId} row={row} at={menu.at} onClose={() => setMenu(null)} />;
  return { openMenu, rowMenu };
}
