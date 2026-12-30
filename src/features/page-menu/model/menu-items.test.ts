import { describe, expect, test } from "bun:test";
import { filterMenu, menuItems, type MenuNode } from "./menu-items";

const page: MenuNode = { kind: "page", favorite_at: null, locked: false, layout: "" };
const actions = (lines: ReturnType<typeof menuItems>) =>
  lines.map((line) => (line === "line" ? "line" : line.action));

describe("menuItems", () => {
  test("a sidebar page gets the row menu", () => {
    expect(actions(menuItems(page))).toEqual([
      "favorite", "line", "copy-link", "duplicate", "rename", "move", "template", "make-database", "trash",
      "line", "open-tab", "open-window", "open-side",
    ]);
  });

  test("only pages can be marked as templates, and the mark shows", () => {
    const entry = (node: MenuNode, variant?: "row" | "header") =>
      menuItems(node, variant).find((line) => line !== "line" && line.action === "template");
    expect(entry({ ...page, kind: "folder" })).toBeUndefined();
    expect(entry({ ...page, kind: "file" })).toBeUndefined();
    expect(entry(page, "header")).toMatchObject({ label: "Use as template", checked: false });
    expect(entry({ ...page, template: true })).toMatchObject({ label: "Use as template", checked: true });
  });

  test("only an unlocked page that is not a database yet can turn into one", () => {
    const offers = (node: MenuNode, variant?: "row" | "header") => actions(menuItems(node, variant)).includes("make-database");
    expect(offers(page) && offers(page, "header")).toBe(true);
    for (const node of [{ ...page, locked: true }, { ...page, database: true }, { ...page, kind: "folder" as const }, { ...page, kind: "file" as const }]) {
      expect(offers(node) || offers(node, "header")).toBe(false);
    }
  });

  test("a page can be shared by link, in a build that can share", () => {
    const offers = (node: MenuNode, variant?: "row" | "header") => actions(menuItems(node, variant)).includes("share");
    expect(offers({ ...page, canShare: true }) && offers({ ...page, canShare: true }, "header")).toBe(true);
    expect(offers(page) || offers(page, "header") || offers({ ...page, kind: "file", canShare: true })).toBe(false);
  });

  test("a favorite page offers to remove it", () => {
    const first = menuItems({ ...page, favorite_at: 5 })[0];
    expect(first !== "line" && first.label).toBe("Remove from Favorites");
  });

  test("a folder gets the folder subset", () => {
    expect(actions(menuItems({ ...page, kind: "folder" }))).toEqual(["favorite", "line", "duplicate", "rename", "move", "trash"]);
  });

  test("a file can be opened beside or in full window", () => {
    expect(actions(menuItems({ ...page, kind: "file" }))).toEqual([
      "favorite", "line", "rename", "move", "trash", "line", "open-side", "open-full",
    ]);
  });

  test("the page header gets the full menu with submenus", () => {
    expect(actions(menuItems(page, "header"))).toEqual([
      "copy-link", "copy-contents", "duplicate", "move", "history", "template", "make-database", "line",
      "appearance", "ai", "export", "lock", "line", "trash", "line", "more",
    ]);
  });

  test("export offers Markdown, Word and PDF", () => {
    const lines = menuItems(page, "header");
    const exportEntry = lines.find((line) => line !== "line" && line.action === "export");
    expect(exportEntry !== "line" && exportEntry?.children?.map((entry) => entry.action)).toEqual([
      "export-md", "export-docx", "export-pdf",
    ]);
  });

  test("toggles show what is on", () => {
    const lines = menuItems({ ...page, locked: true, layout: '{"font":"serif","full":true}' }, "header");
    const checked = filterMenu(lines, " ").flatMap((line) =>
      line === "line" ? [] : [line, ...(line.children ?? [])].filter((entry) => entry.checked).map((entry) => entry.action),
    );
    expect(checked).toEqual(["font-serif", "full-width", "lock"]);
  });
});

describe("filterMenu", () => {
  test("search finds actions inside submenus too", () => {
    const found = filterMenu(menuItems(page, "header"), "WINDOW");
    expect(actions(found)).toEqual(["open-window"]);
  });

  test("search drops separators", () => {
    expect(actions(filterMenu(menuItems(page, "header"), "copy"))).toEqual(["copy-link", "copy-contents", "copy-for-ai"]);
  });
});

describe("sharing by link", () => {
  const shares = (kind: "page" | "folder" | "file", canShare: boolean) =>
    actions(menuItems({ kind, favorite_at: null, locked: false, layout: "", canShare }, "row")).includes("share");

  test("pages and folders can be shared, files cannot", () => {
    expect([shares("page", true), shares("folder", true), shares("file", true)]).toEqual([true, true, false]);
  });

  test("a build that cannot share offers it nowhere", () => {
    expect([shares("page", false), shares("folder", false)]).toEqual([false, false]);
  });
});
