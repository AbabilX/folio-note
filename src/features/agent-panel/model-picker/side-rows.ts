import type { SessionInfo } from "../model/agent-types";

export type SideRow =
  | { kind: "header"; key: string; name: string }
  | { kind: "value"; key: string; optionId: string; valueId: string; name: string; selected: boolean }
  | { kind: "writes"; key: string; on: boolean };

function editableOptions(session: SessionInfo | null) {
  return session?.options.filter((option) => option.category !== "model") ?? [];
}

export function hasSideOptions(session: SessionInfo | null): boolean {
  return editableOptions(session).length > 0;
}

export function buildSideRows(session: SessionInfo | null, allowWrites: boolean): SideRow[] {
  const sections = editableOptions(session).flatMap((option): SideRow[] => [
    { kind: "header", key: `header-${option.id}`, name: option.name },
    ...option.values.map((value): SideRow => ({
      kind: "value",
      key: `${option.id}-${value.id}`,
      optionId: option.id,
      valueId: value.id,
      name: value.name,
      selected: value.id === option.current,
    })),
  ]);
  return [...sections, { kind: "writes", key: "writes", on: allowWrites }];
}
