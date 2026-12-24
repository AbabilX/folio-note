import type { DatabaseRow, PageStatus, PropertiesChange } from "../../../lib/types";
import { pendingChange } from "../../editor/page-properties/pending-change";
import { EMPTY_PROPERTIES } from "../../editor/page-properties/properties-model";
import type { FieldRef } from "../model/field-ref";
import type { SnapshotPatch } from "./snapshot-patches";
import type { StoreDeps } from "./store-deps";

const MOST_TITLE_CHARACTERS = 200;

const fieldIdOf = (ref: FieldRef) => (ref.startsWith("f:") ? Number(ref.slice(2)) : null);
const tagList = (value: string | null): string[] => (value ? JSON.parse(value) : []);

export function isCellValue(ref: FieldRef, value: string | null): boolean {
  if (ref === "edited") return false;
  if (ref !== "tags" || value === null) return true;
  try {
    const found: unknown = JSON.parse(value);
    return Array.isArray(found) && found.every((tag) => typeof tag === "string");
  } catch {
    return false;
  }
}

export function rawCell(row: DatabaseRow, ref: FieldRef): string | null {
  const fieldId = fieldIdOf(ref);
  if (fieldId !== null) return row.values[fieldId] ?? null;
  if (ref === "title") return row.node.title;
  if (ref === "tags") return row.tags.length ? JSON.stringify(row.tags) : null;
  if (ref === "status") return row.status || null;
  if (ref === "date") return row.date;
  return ref === "url" ? row.url : null;
}

const storedTitle = (typed: string) => [...typed.trim()].slice(0, MOST_TITLE_CHARACTERS).join("") || "Untitled";

export function stillHolds(row: DatabaseRow, ref: FieldRef, expected: string | null): boolean {
  if (ref === "tags") return true;
  const current = rawCell(row, ref);
  return current === expected || (ref === "title" && current === storedTitle(expected ?? ""));
}

function withCell(row: DatabaseRow, ref: FieldRef, value: string | null): DatabaseRow {
  const fieldId = fieldIdOf(ref);
  if (fieldId !== null) {
    const values = { ...row.values };
    if (value === null) delete values[fieldId];
    else values[fieldId] = value;
    return { ...row, values };
  }
  if (ref === "title") return { ...row, node: { ...row.node, title: value ?? "" } };
  if (ref === "tags") return { ...row, tags: tagList(value) };
  if (ref === "status") return { ...row, status: (value ?? "") as PageStatus };
  return ref === "date" ? { ...row, date: value } : { ...row, url: value };
}

export interface CellMove {
  rowId: number;
  ref: FieldRef;
  from: string | null;
  to: string | null;
}

export function patchCells(moves: CellMove[]): SnapshotPatch {
  const movesByRow = new Map<number, CellMove[]>();
  for (const move of moves) movesByRow.set(move.rowId, [...(movesByRow.get(move.rowId) ?? []), move]);
  const change = (row: DatabaseRow) => (movesByRow.get(row.node.id) ?? []).reduce((next, { ref, to }) => withCell(next, ref, to), row);
  return (snapshot) => ({ ...snapshot, rows: snapshot.rows.map(change) });
}

interface CellWrite extends CellMove {
  icon: string;
}

export async function writeCell({ notes, databases }: StoreDeps, { rowId, ref, from, to, icon }: CellWrite): Promise<void> {
  const fieldId = fieldIdOf(ref);
  if (fieldId !== null) return databases.setValue(rowId, fieldId, to);
  if (ref === "title") {
    await notes.renameNode(rowId, to ?? "", icon);
    return;
  }
  let change: PropertiesChange = { [ref]: ref === "status" ? (to ?? "") : to };
  if (ref === "tags") {
    const merge = pendingChange({ tags: tagList(to) }, { ...EMPTY_PROPERTIES, tags: tagList(from) });
    change = merge(await notes.getPageProperties(rowId));
  }
  await notes.setPageProperties(rowId, change);
}
