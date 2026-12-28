import { describe, expect, test } from "bun:test";
import { readHostMessage, viewerMessage } from "./host-messages";

const host = {} as Window;
const event = (data: unknown, source: unknown = host) => ({ data, source }) as MessageEvent;

describe("messages between the docs page and the viewer", () => {
  test("reads show and theme from the page around the viewer", () => {
    expect(readHostMessage(event({ source: "folio-viewer", type: "show", note: { a: 1 }, theme: "dark" }), host)).toEqual({ type: "show", note: { a: 1 }, theme: "dark" });
    expect(readHostMessage(event({ source: "folio-viewer", type: "theme", theme: "dark" }), host)).toEqual({ type: "theme", theme: "dark" });
  });

  test("an unknown theme is light", () => {
    expect(readHostMessage(event({ source: "folio-viewer", type: "theme", theme: "x" }), host)).toEqual({ type: "theme", theme: "light" });
  });

  test("ignores other windows, other senders and unknown types", () => {
    const show = { source: "folio-viewer", type: "show", note: {}, theme: "light" };
    expect(readHostMessage(event(show, {}), host)).toBeNull();
    expect(readHostMessage(event(show, null), host)).toBeNull();
    for (const data of [null, "show", 1, [], {}, { ...show, source: "x" }, { ...show, type: "ready" }, { ...show, type: "__proto__" }]) {
      expect(readHostMessage(event(data), host)).toBeNull();
    }
  });

  test("the viewer's own messages carry the agreed fields", () => {
    expect(viewerMessage({ type: "ready", format: 1 })).toEqual({ source: "folio-viewer", type: "ready", format: 1 });
    expect(viewerMessage({ type: "problem", reason: "invalid" })).toEqual({ source: "folio-viewer", type: "problem", reason: "invalid" });
  });
});
