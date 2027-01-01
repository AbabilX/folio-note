import type { ToolCard } from "./agent-types";
import { fieldsOf, toolVerb } from "./steps";

export type StepKind =
  | "read" | "outline" | "search" | "list" | "create" | "edit" | "move" | "rename" | "trash" | "command" | "web" | "other";

export interface StepTarget {
  pageId?: number;
  text: string;
}

type TitleOf = (id: number) => string | undefined;

const FOLIO_KINDS: Record<string, StepKind> = {
  read_page: "read",
  read_file: "read",
  read_attachment: "read",
  page_outline: "outline",
  grep: "search",
  search: "search",
  list_spaces: "list",
  list_tree: "list",
  list_trash: "list",
  list_tasks: "list",
  backlinks: "list",
  recent_pages: "list",
  list_essentials: "list",
  list_icons: "list",
  list_templates: "list",
  list_tags: "list",
  find_pages: "list",
  read_database: "read",
  create_database: "create",
  add_database_row: "create",
  create_space: "create",
  create_page: "create",
  create_folder: "create",
  create_file: "create",
  duplicate_node: "create",
  attach_file: "create",
  draw_picture: "create",
  make_pdf: "create",
  create_from_template: "create",
  open_daily_note: "create",
  move_node: "move",
  rename_node: "rename",
  rename_space: "rename",
  trash_node: "trash",
};

const AGENT_KINDS: Record<string, StepKind> = {
  read: "read",
  search: "search",
  edit: "edit",
  delete: "trash",
  move: "move",
  execute: "command",
  fetch: "web",
};

export function stepKind(tool: ToolCard): StepKind {
  if (tool.folio_tool) return FOLIO_KINDS[tool.folio_tool] ?? "edit";
  return AGENT_KINDS[tool.kind] ?? "other";
}

export function stepVerb(tool: ToolCard): string {
  return toolVerb(tool);
}

export function stepTarget(tool: ToolCard, titleOf: TitleOf): StepTarget | null {
  if (!tool.folio_tool) return null;
  const fields = fieldsOf(tool.input);
  if (typeof fields.query === "string") return { text: `“${fields.query}”` };
  const id = fields.page_id ?? fields.node_id;
  if (typeof id === "number") return { pageId: id, text: titleOf(id) ?? `#${id}` };
  if (typeof fields.title === "string") return { text: fields.title };
  if (typeof fields.name === "string") return { text: fields.name };
  const database = fields.database_id;
  if (typeof database === "number") return { pageId: database, text: titleOf(database) ?? `#${database}` };
  return null;
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

function readMeta(tool: ToolCard): string {
  const range = tool.output?.slice(0, 400).match(/lines (\d+)-(\d+) of (\d+)/);
  if (range) return `lines ${range[1]}–${range[2]} of ${range[3]}`;
  const fields = fieldsOf(tool.input);
  if (typeof fields.start_line !== "number") return "";
  const end = typeof fields.end_line === "number" ? fields.end_line : fields.start_line;
  return end === fields.start_line ? `line ${end}` : `lines ${fields.start_line}–${end}`;
}

function searchMeta(output: string): string {
  if (output.startsWith("No matches")) return "no results";
  const count = (output.match(/^\[[a-z]+ \d+\]/gm) ?? []).length;
  return count > 0 ? plural(count, "result") : "";
}

function moveMeta(tool: ToolCard, titleOf: TitleOf): string {
  const fields = fieldsOf(tool.input);
  if (typeof fields.parent_id === "number") return `to ${titleOf(fields.parent_id) ?? `#${fields.parent_id}`}`;
  if (fields.parent_id === null) return typeof fields.space_id === "number" ? `to Space #${fields.space_id}` : "to Top level";
  return "";
}

export function stepMeta(tool: ToolCard, titleOf: TitleOf): string {
  const output = tool.output ?? "";
  switch (tool.folio_tool) {
    case "read_page":
    case "read_file":
      return readMeta(tool);
    case "page_outline":
      return output.slice(0, 400).match(/(\d+ headings?)/)?.[1] ?? "";
    case "grep":
      return output.match(/^(\d+ match(?:es)?)/)?.[1] ?? "";
    case "search":
      return searchMeta(output.slice(0, 20000));
    case "move_node":
      return moveMeta(tool, titleOf);
    default:
      return "";
  }
}
