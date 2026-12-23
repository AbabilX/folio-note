import type { DatabaseSnapshot } from "../../../lib/types";
import type { Patch } from "./optimistic-session";

export type SnapshotPatch = Patch<DatabaseSnapshot>;

type ListName = "fields" | "views";

export function removeRow(rowId: number): SnapshotPatch {
  return (snapshot) => ({ ...snapshot, rows: snapshot.rows.filter((row) => row.node.id !== rowId) });
}

function moved<Item>(items: Item[], isMoved: (item: Item) => boolean, index: number): Item[] {
  const found = items.find(isMoved);
  if (!found) return items;
  const others = items.filter((item) => item !== found);
  others.splice(Math.max(0, index), 0, found);
  return others;
}

export function moveRowTo(rowId: number, index: number): SnapshotPatch {
  return (snapshot) => ({ ...snapshot, rows: moved(snapshot.rows, (row) => row.node.id === rowId, index) });
}

export function changeList<Name extends ListName>(name: Name, change: (items: DatabaseSnapshot[Name]) => DatabaseSnapshot[Name]): SnapshotPatch {
  return (snapshot) => ({ ...snapshot, [name]: change(snapshot[name]) });
}

export function moveInList(name: ListName, id: number, index: number): SnapshotPatch {
  return (snapshot) => {
    const sorted = [...snapshot[name]].sort((left, right) => left.position - right.position);
    const next = moved(sorted, (item) => item.id === id, index).map((item, position) => ({ ...item, position }));
    return { ...snapshot, [name]: next };
  };
}

export function upsertIn<Name extends ListName>(name: Name, item: DatabaseSnapshot[Name][number]): SnapshotPatch {
  return (snapshot) => {
    const items = snapshot[name] as { id: number }[];
    const exists = items.some((other) => other.id === item.id);
    const next = exists ? items.map((other) => (other.id === item.id ? item : other)) : [...items, item];
    return { ...snapshot, [name]: next };
  };
}
