import type { DatabaseField, FieldOption } from "../../../lib/types";

export function optionsOf(fields: DatabaseField[] | undefined, fieldId: number): FieldOption[] {
  return fields?.find((field) => field.id === fieldId)?.options ?? [];
}

export function withUnseenOptions(options: FieldOption[], shown: FieldOption[], stored: FieldOption[]): FieldOption[] {
  const seen = new Set([...shown, ...options].map((option) => option.id));
  return [...options, ...stored.filter((option) => !seen.has(option.id))];
}
