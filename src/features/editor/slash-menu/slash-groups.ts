import { templates } from "../../genui/templates";
import type { SlashItem, SlashItemId } from "./slash-items";

const GROUPS = ["Basic", "Lists", "Media", "Database", "Layout", "Advanced"] as const;

type SlashGroup = (typeof GROUPS)[number];

const GROUP_OF: Record<SlashItemId, SlashGroup> = {
  text: "Basic",
  heading1: "Basic",
  heading2: "Basic",
  heading3: "Basic",
  quote: "Basic",
  divider: "Basic",
  table: "Basic",
  page: "Basic",
  linkToPage: "Basic",
  dateToday: "Basic",
  pickDate: "Basic",
  bullet: "Lists",
  numbered: "Lists",
  todo: "Lists",
  toggle: "Lists",
  image: "Media",
  file: "Media",
  tableView: "Database",
  boardView: "Database",
  calendarView: "Database",
  galleryView: "Database",
  listView: "Database",
  linkedDatabase: "Database",
  callout: "Layout",
  calloutInfo: "Layout",
  calloutWarning: "Layout",
  calloutSuccess: "Layout",
  toc: "Layout",
  columns2: "Layout",
  columns3: "Layout",
  code: "Advanced",
  mathBlock: "Advanced",
  mathInline: "Advanced",
  mermaid: "Advanced",
  genui: "Advanced",
  ...Object.fromEntries(templates.map((_, index) => [`genui-${index}`, "Advanced" as const])),
};

export function groupOf(item: SlashItem): SlashGroup {
  return GROUP_OF[item.id];
}

export function inGroupOrder(items: SlashItem[]): SlashItem[] {
  return GROUPS.flatMap((group) => items.filter((item) => groupOf(item) === group));
}

export function headingAt(items: SlashItem[], index: number): SlashGroup | null {
  const group = groupOf(items[index]);
  return index > 0 && groupOf(items[index - 1]) === group ? null : group;
}
