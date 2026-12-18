const VERBS: Record<string, string> = {
  list_spaces: "Listed spaces",
  list_tree: "Looked at pages",
  search: "Searched",
  read_page: "Read page",
  create_page: "Created page",
  create_folder: "Created folder",
  update_page: "Rewrote page",
  append_to_page: "Added to page",
  edit_page: "Edited page",
  rename_node: "Renamed",
  move_node: "Moved",
  attach_file: "Attached file",
};

export const WRITE_STEPS = ["create_page", "create_folder", "update_page", "append_to_page", "edit_page", "rename_node", "move_node", "attach_file"];

function readInput(input: string): Record<string, unknown> {
  try {
    const value = JSON.parse(input);
    return value && typeof value === "object" ? value : {};
  } catch {
    return {};
  }
}

export function stepPageId(input: string): number | null {
  const fields = readInput(input);
  const id = fields.page_id ?? fields.id ?? fields.node_id;
  return typeof id === "number" ? id : null;
}

function stepDetail(fields: Record<string, unknown>, titleOf: (id: number) => string | undefined): string {
  if (typeof fields.query === "string") return `'${fields.query}'`;
  if (typeof fields.title === "string") return fields.title;
  const id = fields.page_id ?? fields.id ?? fields.node_id;
  if (typeof id === "number") return titleOf(id) ?? `#${id}`;
  return "";
}

export function describeStep(name: string, input: string, titleOf: (id: number) => string | undefined): string {
  const verb = VERBS[name] ?? name.replace(/_/g, " ");
  const detail = stepDetail(readInput(input), titleOf);
  return detail ? `${verb} · ${detail}` : verb;
}

function duration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export function workedLabel(seconds: number, steps: number): string {
  if (steps === 0) return `Worked ${duration(seconds)}`;
  return `Worked ${duration(seconds)} · ${steps} ${steps === 1 ? "step" : "steps"}`;
}
