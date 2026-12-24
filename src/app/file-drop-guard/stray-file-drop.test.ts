import { describe, expect, test } from "bun:test";
import { stopStrayFileDrop } from "./stray-file-drop";

function dropEvent(types: string[], handled = false) {
  const event = { defaultPrevented: handled, dataTransfer: { types, dropEffect: "copy" }, preventDefault: () => (event.defaultPrevented = true) };
  return event;
}

describe("stopStrayFileDrop", () => {
  test("a file dropped where nothing takes files does not open in the window", () => {
    const event = dropEvent(["Files"]);
    stopStrayFileDrop(event as unknown as DragEvent);
    expect(event.defaultPrevented).toBe(true);
    expect(event.dataTransfer.dropEffect).toBe("none");
  });

  test("a drop that something already took stays as it is", () => {
    const event = dropEvent(["Files"], true);
    stopStrayFileDrop(event as unknown as DragEvent);
    expect(event.dataTransfer.dropEffect).toBe("copy");
  });

  test("dragging text or blocks is left alone", () => {
    const event = dropEvent(["text/plain", "text/html"]);
    stopStrayFileDrop(event as unknown as DragEvent);
    expect(event.defaultPrevented).toBe(false);
  });
});
