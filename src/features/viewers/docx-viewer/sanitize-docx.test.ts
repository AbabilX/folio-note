import { describe, expect, test } from "bun:test";
import { isSafeLinkHref, isSafeRasterDataUrl, sanitizeCssText, sanitizeDocxNodes } from "./sanitize-docx";

class FakeNode {
  nodeType: number;
  parentNode: FakeElement | null = null;
  textContent: string | null;

  constructor(nodeType: number, textContent: string | null = null) {
    this.nodeType = nodeType;
    this.textContent = textContent;
  }
}

class FakeElement extends FakeNode {
  tagName: string;
  private attrMap = new Map<string, string>();
  childNodes: FakeNode[] = [];

  constructor(tagName: string, attrs: Record<string, string> = {}, children: FakeNode[] = []) {
    super(1, null);
    this.tagName = tagName;
    for (const [name, value] of Object.entries(attrs)) this.attrMap.set(name, value);
    for (const child of children) this.appendChild(child);
  }

  get attributes(): Array<{ name: string; value: string }> {
    return Array.from(this.attrMap.entries(), ([name, value]) => ({ name, value }));
  }

  getAttribute(name: string): string | null {
    return this.attrMap.get(name) ?? null;
  }

  setAttribute(name: string, value: string): void {
    this.attrMap.set(name, value);
  }

  removeAttribute(name: string): void {
    this.attrMap.delete(name);
  }

  appendChild(child: FakeNode): void {
    child.parentNode = this;
    this.childNodes.push(child);
  }

  removeChild(child: FakeNode): void {
    const index = this.childNodes.indexOf(child);
    if (index >= 0) this.childNodes.splice(index, 1);
    child.parentNode = null;
  }
}

const el = (tag: string, attrs: Record<string, string> = {}, children: FakeNode[] = []) => new FakeElement(tag, attrs, children);
const text = (value: string) => new FakeNode(3, value);
const comment = (value: string) => new FakeNode(8, value);

describe("URL guards", () => {
  test("allows only raster base64 data URLs for images", () => {
    expect(isSafeRasterDataUrl("data:image/png;base64,iVBORw0KGgo=")).toBe(true);
    expect(isSafeRasterDataUrl("data:image/jpeg;base64,/9j/4AAQ")).toBe(true);
    expect(isSafeRasterDataUrl("data:image/svg+xml;base64,PHN2Zy8+")).toBe(false);
    expect(isSafeRasterDataUrl("https://evil.example/logo.png")).toBe(false);
    expect(isSafeRasterDataUrl("javascript:alert(1)")).toBe(false);
  });

  test("allows only bookmarks and http/https links", () => {
    expect(isSafeLinkHref("#section-1")).toBe(true);
    expect(isSafeLinkHref("https://example.com/docs")).toBe(true);
    expect(isSafeLinkHref("http://example.com")).toBe(true);
    expect(isSafeLinkHref("#")).toBe(false);
    expect(isSafeLinkHref("javascript:alert(1)")).toBe(false);
    expect(isSafeLinkHref("file:///etc/passwd")).toBe(false);
    expect(isSafeLinkHref("data:text/html,<script>alert(1)</script>")).toBe(false);
  });
});

describe("sanitizeCssText", () => {
  test("strips @import, external URLs, SVG URLs, and legacy script CSS while keeping raster data URLs", () => {
    const raw = `
      /* hidden */
      @import url("https://evil.example/x.css");
      .a { background: url(https://tracker.example/pixel.png); color: red; }
      .b { background: url("data:image/svg+xml;base64,PHN2Zy8+"); }
      .c { list-style-image: url("data:image/png;base64,iVBORw0KGgo="); }
      .d { width: expression(alert(1)); }
    `;
    const clean = sanitizeCssText(raw);
    expect(clean).not.toContain("@import");
    expect(clean).not.toContain("tracker.example");
    expect(clean).not.toContain("image/svg+xml");
    expect(clean).not.toContain("expression(");
    expect(clean).toContain('url("data:image/png;base64,iVBORw0KGgo=")');
    expect(clean).toContain("color: red;");
  });
});

describe("sanitizeDocxNodes", () => {
  test("removes scripts, iframes, comments, event handlers, javascript links, and unsafe images", () => {
    const styleNode = el("STYLE", { onload: "alert(1)" });
    styleNode.textContent = "@import 'https://evil.example/a.css'; .vw-docx { color: #111; }";

    const safeImg = el("img", { src: "data:image/png;base64,iVBORw0KGgo=", alt: "Logo", onerror: "alert(1)" });
    const svgImg = el("img", { src: "data:image/svg+xml;base64,PHN2Zy8+" });
    const remoteImg = el("img", { src: "https://evil.example/track.png" });
    const badLink = el("a", { href: "javascript:alert(1)", onclick: "x()" }, [text("Click")]);
    const goodLink = el("a", { href: "https://example.com" }, [text("Docs")]);
    const svgShape = el("svg", { viewBox: "0 0 100 10" }, [
      el("line", { x1: "0", y1: "5", x2: "100", y2: "5", stroke: "#000" }),
      el("foreignObject", {}, [el("div", {}, [text("evil")])]),
    ]);

    const wrapper = el("div", { class: "vw-docx-wrapper", style: "background: url(https://evil.example/bg.png); padding: 12px;" }, [
      comment("hidden"),
      el("script", {}, [text("alert(1)")]),
      el("iframe", { src: "https://evil.example" }),
      el("p", { onmouseover: "steal()" }, [text("Hello "), badLink, goodLink]),
      safeImg,
      svgImg,
      remoteImg,
      svgShape,
    ]);

    const result = sanitizeDocxNodes([styleNode as unknown as Node, wrapper as unknown as Node]);

    expect(result.styles).toHaveLength(1);
    expect(result.styles[0].textContent).not.toContain("@import");
    expect(result.styles[0].textContent).toContain(".vw-docx { color: #111; }");
    expect((styleNode as FakeElement).attributes).toHaveLength(0);

    expect(result.bodyNodes).toHaveLength(1);
    expect(wrapper.getAttribute("style")).not.toContain("evil.example");
    expect(wrapper.getAttribute("style")).toContain("padding: 12px;");

    const tags = wrapper.childNodes.map((child) => (child as FakeElement).tagName);
    expect(tags).toEqual(["p", "img", "svg"]);

    const paragraph = wrapper.childNodes[0] as FakeElement;
    expect(paragraph.getAttribute("onmouseover")).toBeNull();
    expect(badLink.getAttribute("href")).toBeNull();
    expect(badLink.getAttribute("onclick")).toBeNull();
    expect(goodLink.getAttribute("href")).toBe("https://example.com");
    expect(safeImg.getAttribute("onerror")).toBeNull();
    expect(safeImg.getAttribute("src")).toBe("data:image/png;base64,iVBORw0KGgo=");

    expect(svgShape.childNodes.map((c) => (c as FakeElement).tagName)).toEqual(["line"]);
  });
});
