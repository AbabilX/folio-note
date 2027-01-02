import type { JSONContent } from "@tiptap/react";
import { parseWidget, type Cell, type Panel } from "../../genui/parse-widget";

function paragraph(value: Cell, marks: JSONContent["marks"] = []): JSONContent {
  const content = String(value).split("\n").flatMap((line, index): JSONContent[] => [
    ...(index ? [{ type: "hardBreak" }] : []),
    ...(line ? [{ type: "text", text: line, marks }] : []),
  ]);
  return { type: "paragraph", content };
}

function heading(title: string, level: number): JSONContent {
  return { type: "heading", attrs: { level }, content: [{ type: "text", text: title }] };
}

function row(cells: Cell[], type: "tableCell" | "tableHeader" = "tableCell"): JSONContent {
  return { type: "tableRow", content: cells.map((cell) => ({ type, content: [paragraph(cell)] })) };
}

function panelBody(panel: Panel): JSONContent[] {
  if (panel.type === "details") {
    return panel.items.flatMap(({ label, value }) => [paragraph(label, [{ type: "bold" }]), paragraph(value)]);
  }
  if (panel.type === "table") {
    return [{ type: "table", content: [row(panel.columns, "tableHeader"), ...panel.rows.map((cells) => row(cells))] }];
  }
  if (panel.type === "comparison") {
    const rows = panel.items.map(({ label, value, previous }) => row([label, previous ?? "", value]));
    return [{ type: "table", content: [row(["", "Previous", "Now"], "tableHeader"), ...rows] }];
  }
  return [{ type: "table", content: panel.items.map(({ label, value }) => row([label, value])) }];
}

/** Word cannot draw a widget, so it gets the titles and numbers as headings and tables. */
export function widgetBlocks(source: string): JSONContent[] | null {
  const widget = parseWidget(source);
  if (!widget) return null;
  if (widget.type !== "dashboard") return [heading(widget.title, 3), ...panelBody(widget)];
  return [heading(widget.title, 3), ...widget.widgets.flatMap((panel) => [heading(panel.title, 4), ...panelBody(panel)])];
}
