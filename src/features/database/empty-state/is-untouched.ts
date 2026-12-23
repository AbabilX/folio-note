import type { DatabaseSnapshot } from "../../../lib/types";

export function isUntouched({ fields, rows, views }: DatabaseSnapshot): boolean {
  return fields.length === 0 && rows.length === 0 && views.length === 1 && views[0].config === "{}";
}
