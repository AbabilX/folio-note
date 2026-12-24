import { fieldsOf, lineText } from "./steps";

const TEXT_LIMIT = 120;
const SHOWN_ELSEWHERE = new Set(["title", "name", "query", "start_line", "end_line", "line", "after_line", "if_revision", "calls"]);
const LABELS = new Map([["markdown", "Text"], ["text", "Text"], ["content", "Text"], ["icon", "Icon"], ["parent_id", "Into"]]);

type TitleOf = (id: number) => string | undefined;

function shortened(text: string): string {
  const line = text.replace(/\s+/g, " ").trim();
  return line.length > TEXT_LIMIT ? `${line.slice(0, TEXT_LIMIT)}…` : line;
}

function readableValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "empty";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (Array.isArray(value)) return value.length > 0 ? value.map(itemName).join(", ") : "none";
  if (typeof value === "object") return itemName(value);
  return String(value);
}

function itemName(item: unknown): string {
  if (typeof item !== "object" || item === null) return String(item);
  const { name, title } = fieldsOf(item);
  return typeof name === "string" ? name : typeof title === "string" ? title : "details";
}

function labelOf(key: string): string {
  const words = key.replace(/_/g, " ");
  return LABELS.get(key) ?? words.charAt(0).toUpperCase() + words.slice(1);
}

function readableField([key, value]: [string, unknown], titleOf: TitleOf): string[] {
  if (key === "values") return Object.entries(fieldsOf(value)).map(([name, inner]) => `${name}: ${shortened(readableValue(inner))}`);
  if (key === "parent_id") return [`Into: ${typeof value === "number" ? (titleOf(value) ?? `#${value}`) : "top level"}`];
  if (SHOWN_ELSEWHERE.has(key) || key.endsWith("_id")) return [];
  return [`${labelOf(key)}: ${shortened(readableValue(value))}`];
}

export function readableInput(input: unknown, titleOf: TitleOf): string {
  const fields = fieldsOf(input);
  const rest = Object.entries(fields).flatMap((entry) => readableField(entry, titleOf));
  return [lineText(fields), ...rest].filter(Boolean).join(" · ");
}
