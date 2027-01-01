import type { ToolCard, TurnEnd } from "./agent-types";

const VERBS: Record<string, string> = {
  list_spaces: "Listed spaces",
  list_tree: "Looked at pages",
  list_trash: "Checked trash",
  search: "Searched",
  grep: "Searched words",
  read_page: "Read page",
  read_file: "Read file",
  page_outline: "Read outline",
  create_page: "Created page",
  create_folder: "Created folder",
  create_file: "Created file",
  write_file: "Wrote file",
  update_page: "Rewrote page",
  append_to_page: "Added to page",
  edit_page: "Edited page",
  edit_lines: "Edited lines",
  insert_lines: "Inserted lines",
  delete_lines: "Deleted lines",
  replace_section: "Replaced section",
  edit_table_cell: "Edited table",
  rename_node: "Renamed",
  move_node: "Moved",
  duplicate_node: "Duplicated",
  list_templates: "Listed templates",
  create_from_template: "Created from template",
  open_daily_note: "Opened daily note",
  attach_file: "Attached file",
  trash_node: "Moved to trash",
  restore_node: "Restored from trash",
  batch: "Made several changes",
  set_properties: "Set properties",
  list_tags: "Listed tags",
  find_pages: "Found pages",
  create_database: "Created database",
  read_database: "Read database",
  add_database_row: "Added row",
  set_row_values: "Updated row",
  add_database_field: "Added field",
  update_database_field: "Changed field",
  delete_database_field: "Deleted field",
  add_database_view: "Added view",
  draw_picture: "Drew picture",
  make_pdf: "Made PDF",
};

const WRITE_TOOLS = [
  "create_page", "create_folder", "create_file", "write_file", "update_page", "append_to_page", "edit_page", "edit_lines",
  "insert_lines", "delete_lines", "replace_section", "set_task", "edit_table_cell", "rename_node", "move_node", "duplicate_node",
  "attach_file", "trash_node", "restore_node", "set_properties", "batch",
  "create_space", "rename_space", "set_icon", "pin_node", "unpin_node", "lock_page", "add_table_row", "delete_table_row",
  "add_table_column", "delete_table_column", "create_from_template", "open_daily_note",
  "create_database", "add_database_row", "set_row_values", "add_database_field", "update_database_field", "delete_database_field", "add_database_view", "draw_picture", "make_pdf",
];

export function fieldsOf(input: unknown): Record<string, unknown> {
  return input && typeof input === "object" && !Array.isArray(input) ? (input as Record<string, unknown>) : {};
}

export function lineText(fields: Record<string, unknown>): string {
  if (typeof fields.start_line === "number") {
    const end = typeof fields.end_line === "number" ? fields.end_line : fields.start_line;
    return end === fields.start_line ? `line ${end}` : `lines ${fields.start_line}–${end}`;
  }
  if (typeof fields.line === "number") return `line ${fields.line}`;
  if (typeof fields.after_line === "number") return `after line ${fields.after_line}`;
  return "";
}

function targetText(fields: Record<string, unknown>, titleOf: (id: number) => string | undefined): string {
  if (typeof fields.query === "string") return `'${fields.query}'`;
  if (typeof fields.title === "string") return fields.title;
  if (typeof fields.name === "string") return fields.name;
  const id = fields.page_id ?? fields.node_id ?? fields.database_id;
  if (typeof id === "number") return titleOf(id) ?? `#${id}`;
  if (typeof fields.file_path === "string") return fields.file_path;
  if (typeof fields.command === "string") return fields.command;
  return "";
}

function moveTargetText(fields: Record<string, unknown>, titleOf: (id: number) => string | undefined): string {
  const base = targetText(fields, titleOf);
  if (!base) return "";
  if (typeof fields.parent_id === "number") return `${base} → ${titleOf(fields.parent_id) ?? `#${fields.parent_id}`}`;
  if (fields.parent_id === null) {
    const dest = typeof fields.space_id === "number" ? `Space #${fields.space_id}` : "Top level";
    return `${base} → ${dest}`;
  }
  return base;
}

export function inputPreview(input: unknown, titleOf: (id: number) => string | undefined): string {
  const fields = fieldsOf(input);
  return [targetText(fields, titleOf), lineText(fields)].filter(Boolean).join(" · ");
}

export function toolVerb(tool: ToolCard): string {
  if (!tool.folio_tool) return tool.title;
  return VERBS[tool.folio_tool] ?? tool.folio_tool.charAt(0).toUpperCase() + tool.folio_tool.slice(1).replace(/_/g, " ");
}

export function toolLabel(tool: ToolCard, titleOf: (id: number) => string | undefined): string {
  if (!tool.folio_tool) return tool.title;
  const verb = toolVerb(tool);
  const fields = fieldsOf(tool.input);
  const detail = tool.folio_tool === "move_node" ? moveTargetText(fields, titleOf) : targetText(fields, titleOf);
  return detail ? `${verb} · ${detail}` : verb;
}

export function changedLines(output: string | undefined): { summary: string; lines: string } | null {
  const match = output?.match(/(?:^|\n)[a-z_]+: (.* became .*?)(?:; revision [^\n]*)?\n([\s\S]*)$/);
  if (!match) return null;
  return { summary: match[1], lines: match[2].replace(/\n+$/, "") };
}

export function isNotesWriteTool(tool: ToolCard): boolean {
  return WRITE_TOOLS.includes(tool.folio_tool ?? "") || tool.kind === "edit";
}

export function isNotesWriteDone(tool: ToolCard): boolean {
  return tool.status === "completed" && WRITE_TOOLS.includes(tool.folio_tool ?? "");
}

function duration(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
}

export function workedLabel(seconds: number, steps: number): string {
  if (steps === 0) return `Worked ${duration(seconds)}`;
  return `Worked ${duration(seconds)} · ${steps} ${steps === 1 ? "step" : "steps"}`;
}

const END_PREFIX: Record<string, string> = {
  cancelled: "Stopped",
  failed: "Failed",
  refused: "Refused",
  max_tokens: "Hit the length limit",
};

export function endLabel(end: TurnEnd | undefined): string {
  if (!end) return "";
  const worked = workedLabel(end.seconds, end.steps);
  const prefix = END_PREFIX[end.status];
  return prefix ? `${prefix} · ${worked}` : worked;
}
