import type { FieldRef } from "./field-ref";
import type { Sort } from "./view-config";

export function setSort(sorts: Sort[], field: FieldRef, direction: Sort["direction"]): Sort[] {
  return [{ field, direction }, ...sorts.filter((sort) => sort.field !== field)];
}
