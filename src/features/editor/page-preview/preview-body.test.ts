import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PreviewBody } from "./preview-body";

const html = (status: "" | "doing", excerpt: string) =>
  renderToStaticMarkup(createElement(PreviewBody, { data: { title: "T", status, tags: ["<i>x"], excerpt } }));

describe("PreviewBody", () => {
  test("shows status, tags and text as text", () => {
    const markup = html("doing", "<script>alert(1)</script>");
    expect(markup).toContain("In progress");
    expect(markup).toContain("&lt;i&gt;x");
    expect(markup).not.toContain("<script>");
  });

  test("says so when a page has nothing", () => {
    expect(html("", "")).toContain("No text yet");
    expect(html("", "hi")).not.toContain("pv-status");
  });
});
