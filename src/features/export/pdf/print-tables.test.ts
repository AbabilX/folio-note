import { describe, expect, test } from "bun:test";
import { liftHeaderRows, tableSize } from "./print-tables";

interface FakeElement {
  tagName: string;
  children: FakeElement[];
  parent?: FakeElement;
}

function element(tagName: string, ...children: FakeElement[]): FakeElement {
  const node: FakeElement = { tagName, children };
  children.forEach((child) => (child.parent = node));
  return node;
}

function asDom(node: FakeElement): HTMLElement {
  const wrap = (item: FakeElement): unknown => ({
    tagName: item.tagName,
    get children() { return item.children.map(wrap); },
    get firstElementChild() { return item.children[0] ? wrap(item.children[0]) : null; },
    __node: item,
    insertBefore(child: { __node: FakeElement }, before: { __node: FakeElement }) {
      child.__node.parent = item;
      item.children.splice(item.children.indexOf(before.__node), 0, child.__node);
    },
    append(child: { __node: FakeElement }) {
      child.__node.parent?.children.splice(child.__node.parent.children.indexOf(child.__node), 1);
      child.__node.parent = item;
      item.children.push(child.__node);
    },
    querySelectorAll(tag: string) {
      const found: unknown[] = [];
      const walk = (current: FakeElement) => current.children.forEach((child) => { if (child.tagName === tag.toUpperCase()) found.push(wrap(child)); walk(child); });
      walk(item);
      return found;
    },
    ownerDocument: { createElement: (tag: string) => wrap(element(tag.toUpperCase())) },
  });
  return wrap(node) as HTMLElement;
}

const names = (node: FakeElement) => node.children.map((child) => child.tagName);

describe("printing tables", () => {
  test("a header row moves into thead so it repeats on every page", () => {
    const table = element("TABLE", element("COLGROUP"), element("TBODY", element("TR", element("TH"), element("TH")), element("TR", element("TD"), element("TD"))));
    liftHeaderRows(asDom(element("DIV", table)));
    expect(names(table)).toEqual(["COLGROUP", "THEAD", "TBODY"]);
    expect(table.children[1].children[0].children.map((cell) => cell.tagName)).toEqual(["TH", "TH"]);
    expect(table.children[2].children).toHaveLength(1);
  });

  test("a table without a header row is left alone", () => {
    const table = element("TABLE", element("TBODY", element("TR", element("TH"), element("TD"))));
    liftHeaderRows(asDom(element("DIV", table)));
    expect(names(table)).toEqual(["TBODY"]);
  });
});

test("wide tables get smaller text", () => {
  expect([1, 5, 6, 9, 10, 40].map(tableSize)).toEqual(["", "", "print-wide", "print-wide", "print-widest", "print-widest"]);
});
