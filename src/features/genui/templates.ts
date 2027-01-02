import type { Panel, Widget } from "./parse-widget";

const items = [{ label: "Mon", value: 6 }, { label: "Tue", value: 4 }, { label: "Wed", value: 9 }];
const panels: Panel[] = [
  { version: 1, type: "metrics", title: "This week", items: [{ label: "Tasks completed", value: 19 }] },
  { version: 1, type: "line", title: "Daily completions", items },
  { version: 1, type: "table", title: "Task log", columns: ["Day", "Done"], rows: items.map(item => [item.label, item.value]) },
  { version: 1, type: "bars", title: "Completed by day", items },
  { version: 1, type: "area", title: "Daily activity", items },
  { version: 1, type: "pie", title: "Share by day", items },
  { version: 1, type: "comparison", title: "Tasks by week", items: items.map(item => ({ ...item, previous: 5 })) },
  { version: 1, type: "details", title: "Notes", items: [{ label: "Next step", value: "Review open tasks." }] },
];
export const templates: Widget[] = [
  { version: 1, type: "dashboard", title: "Weekly review", widgets: panels.slice(0, 3) },
  ...panels,
];
