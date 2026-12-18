import { useEffect, useState } from "react";
import { MenuFrame, type MenuPoint } from "../../page-menu/menu/menu-frame";
import { MenuRow } from "../../page-menu/menu/menu-row";
import "../../page-menu/page-menu.css";
import { moreMenuItems, stepIndex, type MoreMenuId } from "./more-menu-items";

interface MoreMenuProps {
  at: MenuPoint;
  wide: boolean;
  onPick: (id: MoreMenuId) => void;
  onClose: () => void;
}

export function MoreMenu({ at, wide, onPick, onClose }: MoreMenuProps) {
  const items = moreMenuItems(wide);
  const [active, setActive] = useState(0);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "ArrowDown") setActive((current) => stepIndex(current, items.length, 1));
      else if (event.key === "ArrowUp") setActive((current) => stepIndex(current, items.length, -1));
      else if (event.key === "Enter") onPick(items[active].id);
      else return;
      event.preventDefault();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  });

  return (
    <MenuFrame at={at} onClose={onClose}>
      {items.map((item, index) => (
        <MenuRow
          key={item.id}
          icon={item.icon}
          label={item.label}
          shortcutId={item.shortcutId}
          active={index === active}
          onHover={() => setActive(index)}
          onPick={() => onPick(item.id)}
        />
      ))}
    </MenuFrame>
  );
}
