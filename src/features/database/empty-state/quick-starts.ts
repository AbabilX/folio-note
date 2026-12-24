import type { FieldKind, OptionColor, ViewKind } from "../../../lib/types";

export interface QuickStartField {
  name: string;
  kind: FieldKind;
  options?: [string, OptionColor][];
}

export interface QuickStartView {
  kind: ViewKind;
  name: string;
  shown: string[];
}

export interface QuickStart {
  id: "tasks" | "reading" | "project" | "empty";
  name: string;
  about: string;
  fields: QuickStartField[];
  views: QuickStartView[];
}

const PRIORITY: QuickStartField = { name: "Priority", kind: "select", options: [["High", "red"], ["Medium", "yellow"], ["Low", "gray"]] };

export const QUICK_STARTS: QuickStart[] = [
  {
    id: "tasks",
    name: "Tasks tracker",
    about: "Status, priority and dates, as a table, board and calendar",
    fields: [PRIORITY],
    views: [
      { kind: "table", name: "All tasks", shown: ["Name", "Status", "Priority", "Date", "Tags"] },
      { kind: "board", name: "By status", shown: ["Name", "Priority", "Date"] },
      { kind: "calendar", name: "Calendar", shown: ["Name", "Status"] },
    ],
  },
  {
    id: "reading",
    name: "Reading list",
    about: "Books, articles and videos with author and rating",
    fields: [
      { name: "Author", kind: "text" },
      { name: "Type", kind: "select", options: [["Book", "blue"], ["Article", "green"], ["Video", "red"], ["Podcast", "purple"]] },
      { name: "Rating", kind: "number" },
    ],
    views: [
      { kind: "table", name: "All", shown: ["Name", "Author", "Type", "Status", "Rating", "Link"] },
      { kind: "board", name: "By status", shown: ["Name", "Author", "Type"] },
      { kind: "gallery", name: "Shelf", shown: ["Name", "Author", "Rating"] },
    ],
  },
  {
    id: "project",
    name: "Project plan",
    about: "Steps with an owner, priority and budget",
    fields: [{ name: "Owner", kind: "text" }, PRIORITY, { name: "Budget", kind: "number" }],
    views: [
      { kind: "table", name: "Plan", shown: ["Name", "Status", "Owner", "Priority", "Date", "Budget"] },
      { kind: "board", name: "Board", shown: ["Name", "Owner", "Priority", "Date"] },
      { kind: "calendar", name: "Timeline", shown: ["Name", "Owner"] },
      { kind: "list", name: "Short list", shown: ["Name", "Status", "Date"] },
    ],
  },
  {
    id: "empty",
    name: "Empty",
    about: "Start with a plain table",
    fields: [],
    views: [{ kind: "table", name: "Table", shown: ["Name", "Status", "Date", "Tags"] }],
  },
];
