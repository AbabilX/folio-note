import type { KeyboardEvent } from "react";
import type { MenuEntry } from "../model/menu-items";

interface MenuKeys {
  entries: MenuEntry[];
  active: number;
  setActive: (index: number) => void;
  choose: (entry: MenuEntry) => void;
  back: () => boolean;
  query: string;
}

export function menuKeyHandler({ entries, active, setActive, choose, back, query }: MenuKeys) {
  return (event: KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const last = entries.length - 1;
    const handled = () => event.preventDefault();
    if (event.key === "ArrowDown") return handled(), setActive(active >= last ? 0 : active + 1);
    if (event.key === "ArrowUp") return handled(), setActive(active <= 0 ? last : active - 1);
    if (event.key === "Enter" && entries[active]) return handled(), choose(entries[active]);
    if (event.key === "ArrowRight" && entries[active]?.children) return handled(), choose(entries[active]);
    const leaving = event.key === "ArrowLeft" || (event.key === "Backspace" && query === "");
    if (leaving && back()) handled();
  };
}
