import { describe, expect, test } from "bun:test";
import { Editor, type JSONContent, type NodeViewRendererProps } from "@tiptap/core";
import type { ViewMutationRecord } from "@tiptap/pm/view";
import { buildExtensions } from "../editor-extensions";
import { insertBlock, NEW_TOGGLE } from "../slash-menu/block-inserts";
import { toggleView } from "./toggle-view";

function createTestEditor(content: JSONContent, editable = true): Editor {
  const editor = new Editor({
    element: null,
    editable,
    extensions: buildExtensions(() => {}),
    content,
  });
  editor.view.updateState(editor.state.reconfigure({ plugins: editor.extensionManager.plugins }));
  return editor;
}

function pressEnter(editor: Editor): boolean {
  const event = {
    key: "Enter",
    keyCode: 13,
    shiftKey: false,
    ctrlKey: false,
    altKey: false,
    metaKey: false,
    preventDefault() {},
  } as unknown as KeyboardEvent;

  for (const plugin of editor.state.plugins) {
    if (plugin.props.handleKeyDown?.(editor.view, event)) return true;
  }
  return false;
}

class FakeNode {
  parentNode: FakeNode | null = null;
  children: FakeNode[] = [];
  contentEditable = "inherit";
  className = "";
  type = "";
  private attrs = new Map<string, string>();
  private listeners = new Map<string, Array<(event: Event) => void>>();

  append(...nodes: FakeNode[]) {
    for (const child of nodes) {
      child.parentNode = this;
      this.children.push(child);
    }
  }

  appendChild(child: FakeNode): FakeNode {
    child.parentNode = this;
    this.children.push(child);
    return child;
  }

  contains(target: unknown): boolean {
    let cursor: FakeNode | null = target instanceof FakeNode ? target : null;
    while (cursor) {
      if (cursor === this) return true;
      cursor = cursor.parentNode;
    }
    return false;
  }

  setAttribute(name: string, value: string) {
    this.attrs.set(name, value);
  }

  getAttribute(name: string): string | null {
    return this.attrs.get(name) ?? null;
  }

  hasAttribute(name: string): boolean {
    return this.attrs.has(name);
  }

  toggleAttribute(name: string, force?: boolean): boolean {
    const next = force ?? !this.attrs.has(name);
    if (next) this.attrs.set(name, "");
    else this.attrs.delete(name);
    return next;
  }

  addEventListener(type: string, listener: (event: Event) => void) {
    const list = this.listeners.get(type) ?? [];
    list.push(listener);
    this.listeners.set(type, list);
  }

  dispatch(type: string) {
    const event = {
      type,
      target: this,
      preventDefault() {},
      stopPropagation() {},
    } as unknown as Event;
    for (const listener of this.listeners.get(type) ?? []) listener(event);
  }
}

function withFakeDom<T>(run: () => T): T {
  const previousDocument = globalThis.document;
  const previousNode = globalThis.Node;
  const previousHtmlElement = globalThis.HTMLElement;

  const fakeDocument = {
    createElement: () => new FakeNode(),
    createElementNS: () => new FakeNode(),
  };

  Object.assign(globalThis, {
    document: fakeDocument,
    Node: FakeNode,
    HTMLElement: FakeNode,
  });

  try {
    return run();
  } finally {
    Object.assign(globalThis, {
      document: previousDocument,
      Node: previousNode,
      HTMLElement: previousHtmlElement,
    });
  }
}

describe("toggle Enter keyboard behavior", () => {
  test("Enter from summary focuses existing empty body without duplicating a paragraph", () => {
    const editor = createTestEditor({ type: "doc", content: [{ type: "paragraph" }] });
    insertBlock(editor.chain().focus(), NEW_TOGGLE, 2).run();
    editor.commands.insertContent({ type: "text", text: "সমাধান দেখো" });

    pressEnter(editor);

    const toggle = editor.getJSON().content?.[0];
    expect(toggle?.type).toBe("details");
    expect(toggle?.content).toEqual([
      { type: "detailsSummary", content: [{ type: "text", text: "সমাধান দেখো" }] },
      { type: "paragraph" },
    ]);
    expect(editor.state.selection.$from.parent.type.name).toBe("paragraph");
    expect(editor.state.selection.$from.depth).toBe(2);
    editor.destroy();
  });

  test("2x Enter after a paragraph inside a toggle exits directly to a new line below it", () => {
    const editor = createTestEditor({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Title" }] },
            { type: "paragraph", content: [{ type: "text", text: "Body line" }] },
          ],
        },
      ],
    });

    editor.commands.setTextSelection(editor.state.doc.content.size - 2);
    pressEnter(editor);
    expect(editor.state.selection.$from.depth).toBe(2);

    pressEnter(editor);
    expect(editor.state.selection.$from.depth).toBe(1);
    expect(editor.getJSON()).toEqual({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Title" }] },
            { type: "paragraph", content: [{ type: "text", text: "Body line" }] },
          ],
        },
        { type: "paragraph" },
      ],
    });
    editor.destroy();
  });

  test("writing a list after /toggle and pressing Enter exits list then exits toggle without getting trapped", () => {
    const editor = createTestEditor({ type: "doc", content: [{ type: "paragraph" }] });
    insertBlock(editor.chain().focus(), NEW_TOGGLE, 2).run();
    editor.commands.insertContent({ type: "text", text: "সমাধান দেখো" });
    pressEnter(editor);

    editor.chain().toggleBulletList().insertContent({ type: "text", text: "item 1" }).run();
    pressEnter(editor); // empty list item
    pressEnter(editor); // lift out of list into empty paragraph inside toggle
    expect(editor.state.selection.$from.depth).toBe(2);

    pressEnter(editor); // exit toggle to direct new line outside
    expect(editor.state.selection.$from.depth).toBe(1);
    expect(editor.getJSON().content?.map((node) => node.type)).toEqual(["details", "paragraph"]);
    expect(editor.getJSON().content?.[0]?.content?.map((node) => node.type)).toEqual(["detailsSummary", "bulletList"]);
    editor.destroy();
  });

  test("legacy toggle with trailing phantom empty paragraphs still exits cleanly", () => {
    const editor = createTestEditor({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Old" }] },
            { type: "paragraph", content: [{ type: "text", text: "Content" }] },
            { type: "paragraph" },
            { type: "paragraph" },
          ],
        },
      ],
    });

    // Cursor inside the first trailing empty paragraph
    const details = editor.state.doc.child(0);
    const firstEmptyPos = 1 + details.child(0).nodeSize + details.child(1).nodeSize + 1;
    editor.commands.setTextSelection(firstEmptyPos);

    pressEnter(editor);
    expect(editor.state.selection.$from.depth).toBe(1);
    expect(editor.getJSON()).toEqual({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Old" }] },
            { type: "paragraph", content: [{ type: "text", text: "Content" }] },
          ],
        },
        { type: "paragraph" },
      ],
    });
    editor.destroy();
  });

  test("Enter on sole empty body paragraph exits toggle while preserving valid schema", () => {
    const editor = createTestEditor({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Empty" }] },
            { type: "paragraph" },
          ],
        },
      ],
    });

    editor.commands.setTextSelection(editor.state.doc.content.size - 2);
    pressEnter(editor);
    expect(editor.state.selection.$from.depth).toBe(1);
    expect(editor.getJSON()).toEqual({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Empty" }] },
            { type: "paragraph" },
          ],
        },
        { type: "paragraph" },
      ],
    });
    editor.destroy();
  });

  test("Enter on an empty paragraph before non-empty body content stays inside the toggle", () => {
    const editor = createTestEditor({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Title" }] },
            { type: "paragraph" },
            { type: "paragraph", content: [{ type: "text", text: "Keep below" }] },
          ],
        },
      ],
    });

    const details = editor.state.doc.child(0);
    const firstBodyPos = 1 + details.child(0).nodeSize + 1;
    editor.commands.setTextSelection(firstBodyPos);

    pressEnter(editor);
    expect(editor.state.selection.$from.depth).toBe(2);
    expect(editor.getJSON().content?.length).toBe(1);
    editor.destroy();
  });

  test("Enter in the middle of summary moves trailing text into the first body paragraph", () => {
    const editor = createTestEditor({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Hello world" }] },
            { type: "paragraph" },
          ],
        },
      ],
    });

    // Cursor between "Hello" and " world"
    editor.commands.setTextSelection(2 + 5);
    pressEnter(editor);

    expect(editor.getJSON()).toEqual({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Hello" }] },
            { type: "paragraph", content: [{ type: "text", text: " world" }] },
          ],
        },
      ],
    });
    editor.destroy();
  });

  test("nested toggle exits into outer toggle first, then to document root", () => {
    const editor = createTestEditor({
      type: "doc",
      content: [
        {
          type: "details",
          content: [
            { type: "detailsSummary", content: [{ type: "text", text: "Outer" }] },
            {
              type: "details",
              content: [
                { type: "detailsSummary", content: [{ type: "text", text: "Inner" }] },
                { type: "paragraph", content: [{ type: "text", text: "Deep" }] },
              ],
            },
          ],
        },
      ],
    });

    editor.commands.setTextSelection(editor.state.doc.content.size - 3);
    pressEnter(editor); // blank line inside inner
    pressEnter(editor); // exits inner into outer toggle
    expect(editor.state.selection.$from.depth).toBe(2);
    expect(editor.state.selection.$from.node(1).type.name).toBe("details");

    pressEnter(editor); // exits outer to doc root
    expect(editor.state.selection.$from.depth).toBe(1);
    expect(editor.getJSON().content?.map((node) => node.type)).toEqual(["details", "paragraph"]);
    editor.destroy();
  });

  test("Enter at end of a collapsed summary inserts a new paragraph after the toggle", () => {
    withFakeDom(() => {
      const editor = createTestEditor({
        type: "doc",
        content: [
          {
            type: "details",
            content: [
              { type: "detailsSummary", content: [{ type: "text", text: "Closed" }] },
              { type: "paragraph", content: [{ type: "text", text: "Hidden" }] },
            ],
          },
        ],
      });

      const collapsedDom = new FakeNode();
      const baseView = editor.view;
      Object.defineProperty(editor, "view", {
        configurable: true,
        get: () => ({
          get state() {
            return baseView.state;
          },
          dispatch: baseView.dispatch.bind(baseView),
          updateState: baseView.updateState.bind(baseView),
          nodeDOM: () => collapsedDom,
        }),
      });
      editor.commands.setTextSelection(2 + "Closed".length);

      pressEnter(editor);
      expect(editor.state.selection.$from.depth).toBe(1);
      expect(editor.getJSON().content?.map((node) => node.type)).toEqual(["details", "paragraph"]);
      editor.destroy();
    });
  });
});

describe("toggleView expand and collapse", () => {
  test("ignores chrome mutations on dom and button, stops button events, and toggles reliably with content", () => {
    withFakeDom(() => {
      const editor = createTestEditor({
        type: "doc",
        content: [
          {
            type: "details",
            content: [
              { type: "detailsSummary", content: [{ type: "text", text: "সমাধান দেখো" }] },
              {
                type: "bulletList",
                content: [{ type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "item 1" }] }] }],
              },
            ],
          },
        ],
      });

      const detailsNode = editor.state.doc.child(0);
      const view = toggleView({
        node: detailsNode,
        editor,
        getPos: () => 0,
      } as unknown as NodeViewRendererProps);

      const dom = view.dom as unknown as FakeNode;
      const button = dom.children[0];
      const svgIcon = button.children[0];
      const contentDOM = view.contentDOM as unknown as FakeNode;
      const innerParagraph = new FakeNode();
      contentDOM.append(innerParagraph);

      // Non-empty toggle starts collapsed
      expect(dom.hasAttribute("data-open")).toBe(false);
      expect(button.getAttribute("aria-expanded")).toBe("false");

      // Expand works and stays open
      button.dispatch("click");
      expect(dom.hasAttribute("data-open")).toBe(true);
      expect(button.getAttribute("aria-expanded")).toBe("true");

      // Mutations on dom, button, and svg icon are ignored so ProseMirror never recreates the NodeView
      expect(view.ignoreMutation({ type: "attributes", target: dom } as unknown as ViewMutationRecord)).toBe(true);
      expect(view.ignoreMutation({ type: "attributes", target: button } as unknown as ViewMutationRecord)).toBe(true);
      expect(view.ignoreMutation({ type: "attributes", target: svgIcon } as unknown as ViewMutationRecord)).toBe(true);
      expect(view.ignoreMutation({ type: "attributes", target: contentDOM } as unknown as ViewMutationRecord)).toBe(true);
      // Content edits and selection mutations inside contentDOM are still processed by ProseMirror
      expect(view.ignoreMutation({ type: "characterData", target: innerParagraph } as unknown as ViewMutationRecord)).toBe(false);
      expect(view.ignoreMutation({ type: "childList", target: contentDOM } as unknown as ViewMutationRecord)).toBe(false);
      expect(view.ignoreMutation({ type: "selection", target: innerParagraph } as unknown as ViewMutationRecord)).toBe(false);

      // Button events are stopped from bubbling to ProseMirror; content events pass through
      expect(view.stopEvent({ target: button } as unknown as Event)).toBe(true);
      expect(view.stopEvent({ target: svgIcon } as unknown as Event)).toBe(true);
      expect(view.stopEvent({ target: innerParagraph } as unknown as Event)).toBe(false);

      // Collapsing while cursor is inside the list moves cursor to summary end
      const listItemTextPos = 1 + detailsNode.child(0).nodeSize + 3;
      editor.commands.setTextSelection(listItemTextPos);
      button.dispatch("click");
      expect(dom.hasAttribute("data-open")).toBe(false);
      expect(editor.state.selection.$from.parent.type.name).toBe("detailsSummary");

      // Re-expanding after collapse works cleanly
      button.dispatch("click");
      expect(dom.hasAttribute("data-open")).toBe(true);
      expect(button.getAttribute("aria-expanded")).toBe("true");

      view.destroy();
      editor.destroy();
    });
  });

  test("expand and collapse still work on locked read-only pages", () => {
    withFakeDom(() => {
      const editor = createTestEditor(
        {
          type: "doc",
          content: [
            {
              type: "details",
              content: [
                { type: "detailsSummary", content: [{ type: "text", text: "Read only" }] },
                { type: "paragraph", content: [{ type: "text", text: "Answer" }] },
              ],
            },
          ],
        },
        false,
      );

      const view = toggleView({
        node: editor.state.doc.child(0),
        editor,
        getPos: () => 0,
      } as unknown as NodeViewRendererProps);

      const dom = view.dom as unknown as FakeNode;
      const button = dom.children[0];

      button.dispatch("click");
      expect(dom.hasAttribute("data-open")).toBe(true);
      button.dispatch("click");
      expect(dom.hasAttribute("data-open")).toBe(false);

      view.destroy();
      editor.destroy();
    });
  });
});
