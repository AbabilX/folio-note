import { beforeEach, describe, expect, test } from "bun:test";
import type { Attachment } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { insertFiles } from "./insert-files";
import { MAX_FILE_BYTES } from "./upload-limits";

const file = (name: string, size = 10) => ({ name, size }) as File;

const saver = (failing: string[] = []) => async (picked: File): Promise<Attachment> => {
  if (failing.includes(picked.name)) throw new Error("disk full");
  return { id: picked.name, name: picked.name, mime: "x/y", size: picked.size, kind: "file", path: `/p/${picked.name}` };
};

function liveEditor() {
  const editor = headlessEditor(paragraph());
  Object.defineProperty(editor, "isDestroyed", { get: () => false });
  return editor;
}

function names(editor: ReturnType<typeof headlessEditor>) {
  const found: string[] = [];
  editor.state.doc.forEach((node) => node.type.name === "attachment" && found.push(String(node.attrs.name)));
  return found;
}

beforeEach(() => useToastStore.getState().hide());

describe("insertFiles", () => {
  test("attaches all picked files in order", async () => {
    const editor = liveEditor();
    await insertFiles(editor, [1, 2, 3, 4, 5, 6, 7].map((n) => file(`f${n}.pdf`)), undefined, saver());
    expect(names(editor)).toEqual(["f1.pdf", "f2.pdf", "f3.pdf", "f4.pdf", "f5.pdf", "f6.pdf", "f7.pdf"]);
    expect(useToastStore.getState().message).toBeNull();
  });

  test("a failing file does not stop the others and is reported", async () => {
    const editor = liveEditor();
    await insertFiles(editor, [file("a"), file("bad"), file("c")], undefined, saver(["bad"]));
    expect(names(editor)).toEqual(["a", "c"]);
    expect(useToastStore.getState().message).toContain("bad");
  });

  test("a file over the size limit is skipped and reported", async () => {
    const editor = liveEditor();
    await insertFiles(editor, [file("ok"), file("huge", MAX_FILE_BYTES + 1)], undefined, saver());
    expect(names(editor)).toEqual(["ok"]);
    expect(useToastStore.getState().message).toContain("huge");
  });

  test("the upload toast shows real progress as each file is saved", async () => {
    const seen: (number | undefined)[] = [];
    const watching = async (picked: File): Promise<Attachment> => {
      seen.push(useToastStore.getState().progress);
      return saver()(picked);
    };
    await insertFiles(liveEditor(), [file("a"), file("b")], undefined, watching);
    expect(seen).toEqual([0, 0.5]);
  });

  test("one file has no known progress, so the toast stays indeterminate", async () => {
    const seen: (number | undefined)[] = [];
    const watching = async (picked: File): Promise<Attachment> => {
      seen.push(useToastStore.getState().progress);
      return saver()(picked);
    };
    await insertFiles(liveEditor(), [file("a")], undefined, watching);
    expect(seen).toEqual([undefined]);
  });
});
