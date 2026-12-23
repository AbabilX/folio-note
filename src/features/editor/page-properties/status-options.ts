import type { PageStatus } from "../../../lib/types";

export const STATUS_OPTIONS: { value: Exclude<PageStatus, "">; label: string }[] = [
  { value: "todo", label: "To do" },
  { value: "doing", label: "In progress" },
  { value: "done", label: "Done" },
];

export function statusLabel(status: PageStatus): string {
  return STATUS_OPTIONS.find((option) => option.value === status)?.label ?? "";
}
