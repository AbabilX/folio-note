import { useEffect, useRef, type KeyboardEvent, type RefObject } from "react";
import { IS_MAC } from "../../../../lib/shortcuts/platform";
import type { TreeNode } from "../../../../lib/types";
import type { BoardColumnData } from "./model/board-columns";
import { ARROWS, focusAfter, moveAfter, type CardFocus } from "./model/board-keys";
import { slotWithout } from "./model/drop-plan";

interface BoardKeysInput {
  boardRef: RefObject<HTMLElement | null>;
  columns: BoardColumnData[];
  move: (rowId: number, fromKey: string, toKey: string, slot: number) => void;
}

const cardName = (key: string, rowId: number) => `${key}:${rowId}`;

export function useBoardKeys({ boardRef, columns, move }: BoardKeysInput) {
  const wanted = useRef<string | null>(null);

  const find = (name: string) => [...(boardRef.current?.querySelectorAll<HTMLElement>("[data-card]") ?? [])].find((card) => card.dataset.card === name);

  useEffect(() => {
    if (!wanted.current) return;
    const card = find(wanted.current);
    if (!card) return;
    wanted.current = null;
    card.focus();
  });

  return (event: KeyboardEvent, spot: CardFocus, { id: rowId, locked }: TreeNode) => {
    if (!ARROWS.includes(event.key) || event.altKey || event.shiftKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (!(IS_MAC ? event.metaKey : event.ctrlKey)) {
      const next = focusAfter(columns, spot, event.key);
      const row = next && columns.find((column) => column.key === next.key)?.rows[next.index];
      if (next && row) find(cardName(next.key, row.node.id))?.focus();
      return;
    }
    if (locked) return;
    const target = moveAfter(columns, spot, event.key);
    if (!target) return;
    const cards = columns.find((column) => column.key === target.key)?.rows.map((row) => row.node.id) ?? [];
    const sameColumn = target.key === spot.key;
    wanted.current = cardName(target.key, rowId);
    move(rowId, spot.key, target.key, sameColumn ? target.index : slotWithout(target.index, cards, rowId));
  };
}
