import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CoverArt } from "./cover-art";
import { CoverFrame } from "./cover-frame";
import { CoverPickerPanel } from "./cover-picker-panel";
import { GRADIENT_NAMES } from "./model/cover";
import { TitleTools } from "./title-tools";

const nothing = () => undefined;
const draw = (element: ReturnType<typeof createElement>) => renderToStaticMarkup(element);
const frame = (locked: boolean, kind: "image" | "gradient") =>
  draw(createElement(CoverFrame, { cover: kind === "image" ? { kind, id: "abc", y: 20 } : { kind, name: "dawn" }, locked, onSave: nothing, onUpload: nothing }));

describe("cover frame", () => {
  test("a gradient can be changed or removed but not repositioned", () => {
    const html = frame(false, "gradient");
    expect(html).toContain('data-gradient="dawn"');
    expect(html).toContain("Change");
    expect(html).toContain("Remove");
    expect(html).not.toContain("Reposition");
  });

  test("a picture can be repositioned", () => {
    expect(frame(false, "image")).toContain("Reposition");
  });

  test("a locked page shows no buttons", () => {
    expect(frame(true, "image")).not.toContain("<button");
    expect(frame(true, "gradient")).not.toContain("<button");
  });
});

describe("cover art", () => {
  test("a picture waits with a fill and a gradient is drawn at once", () => {
    const html = draw(createElement(CoverArt, { cover: { kind: "image", id: "abc", y: 20 } }));
    expect(html).toContain("Loading picture");
    expect(draw(createElement(CoverArt, { cover: { kind: "gradient", name: "sea" } }))).toContain('data-gradient="sea"');
  });
});

describe("cover picker", () => {
  test("offers every gradient and an upload", () => {
    const html = draw(createElement(CoverPickerPanel, { current: "sea", onGradient: nothing, onUpload: nothing }));
    for (const name of GRADIENT_NAMES) expect(html).toContain(`data-gradient="${name}"`);
    expect(html).toContain("Upload a picture");
  });
});

describe("title tools", () => {
  const tools = (hasIcon: boolean, hasCover: boolean, locked = false) =>
    draw(createElement(TitleTools, { hasIcon, hasCover, locked, onAddIcon: nothing, onAddCover: nothing }));

  test("offers what the page lacks", () => {
    expect(tools(false, false)).toContain("Add icon");
    expect(tools(false, false)).toContain("Add cover");
    expect(tools(true, false)).not.toContain("Add icon");
    expect(tools(false, true)).not.toContain("Add cover");
  });

  test("is empty when nothing is missing or the page is locked", () => {
    expect(tools(true, true)).toBe("");
    expect(tools(false, false, true)).toBe("");
  });
});
