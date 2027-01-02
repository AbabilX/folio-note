import { expect, test } from "bun:test";
import { parseBlocks } from "../agent-panel/model/markdown";
import { parseWidget } from "./parse-widget";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { MarkdownView } from "../agent-panel/messages/markdown-view";

const item = { label: "আজ", value: 5 };
const widget = { version: 1, type: "bars", title: "<script>alert(1)</script>", items: [item] };
const source = JSON.stringify(widget);
const fence = "\x60\x60\x60genui\n" + source;
test("only completed GenUI fences render and labels are escaped", () => {
  expect(parseBlocks(fence)[0].type).toBe("code");
  const html = renderToStaticMarkup(createElement(MarkdownView, { text: fence + "\n```" }));
  expect(html).toContain("genui");
  expect(html).toContain("&lt;script&gt;");
  expect(html).toContain("আজ");
});
test("accept supported widgets only", () => {
  for (const type of ["bars", "metrics", "details"]) {
    expect(parseWidget(JSON.stringify({ ...widget, type }))?.type).toBe(type);
  }
  for (const change of [{version:2}, {type:"html"}, {onClick:"run"}, {items:[]},
    {items:Array(101).fill(item)}, {items:[null]}, {items:[{...item,value:-1}]}]) {
    expect(parseWidget(JSON.stringify({...widget,...change}))).toBeNull();
  }
  for (const bad of ["{", "null", " ".repeat(65537)+source, source.replace(":5",":1e999")]) {
    expect(parseWidget(bad)).toBeNull();
  }
});

import { GenUI } from "./index";
import { templates } from "./templates";
import { visibleRows } from "./table";

test("dashboard and templates render, with all data in print mode", () => {
  for (const template of templates) {
    const parsed = parseWidget(JSON.stringify(template))!;
    expect(parsed).toBeTruthy();
    const html = renderToStaticMarkup(createElement(GenUI, {widget:parsed, print:true}));
    expect(html).toContain(template.title);
    if (template.type === "line") expect(html).toContain("<title>Mon · 6</title>");
    expect(html).not.toContain("<input");
    expect(html).not.toContain("<details");
    if (["pie","line","area"].includes(template.type)) expect(html).toContain("<svg");
  }
});
test("reject recursive dashboards, ragged tables and invalid comparison values", () => {
  const dashboard = {version:1,type:"dashboard",title:"A",widgets:[widget]};
  expect(parseWidget(JSON.stringify({...dashboard,widgets:[dashboard]}))).toBeNull();
  expect(parseWidget(JSON.stringify({version:1,type:"table",title:"T",columns:["A"],rows:[[1,2]]}))).toBeNull();
  expect(parseWidget(JSON.stringify({...widget,type:"comparison"}))).toBeNull();
});
test("table filters and sorts numerically without changing stored rows", () => {
  const rows = [["Dhaka",12],["Dhaka",2],["Other",1]];
  expect(visibleRows(rows,"dhaka",1,false)).toEqual([rows[1],rows[0]]);
  expect(rows[0][1]).toBe(12);
});

import { AgentSelection, selectionText } from "./selection";

test("only the desktop agent gets an explicit attachment action, never print or viewer", () => {
  const render = (print: boolean) => createElement(GenUI, {widget:templates[1], print});
  const desktop = (print: boolean) => renderToStaticMarkup(createElement(AgentSelection.Provider, {value: () => {}},render(print)));
  expect(desktop(false)).toContain("Attach to agent");
  expect(desktop(true)).not.toContain("Attach to agent");
  expect(renderToStaticMarkup(render(false))).not.toContain("Attach to agent");
  expect(selectionText(widget)).toContain("data only");
  expect(selectionText(widget)).toContain(JSON.stringify(widget));
});

test("charts have named view controls and accessible point labels", () => {
  const html = renderToStaticMarkup(createElement(GenUI, {widget:templates.find(t => t.type === "line")!}));
  expect(html).toContain('aria-label="View as area"');
  expect(html).toContain('aria-label="Mon · 6"');
  expect(html).not.toContain("<select");
});
