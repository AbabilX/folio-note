import { describe, expect, test } from "bun:test";
import { getSchema } from "@tiptap/core";
import { EditorState } from "@tiptap/pm/state";
import StarterKit from "@tiptap/starter-kit";
import { closingColonTransaction } from "./closing-colon";
import { emojiAllowedAt, isEmojiQuery } from "./emoji-rules";

const schema = getSchema([StarterKit]);

function paragraphState(text: string, mark?: "code" | "link", block = "paragraph") {
  const marks = mark ? [{ type: mark, attrs: mark === "link" ? { href: "https://a.test" } : {} }] : [];
  const doc = schema.nodeFromJSON({ type: "doc", content: [{ type: block, content: [{ type: "text", text, marks }] }] });
  return EditorState.create({ doc });
}

function allowed(text: string, mark?: "code" | "link", block?: string) {
  const state = paragraphState(text, mark, block);
  const from = text.lastIndexOf(":") + 1;
  return emojiAllowedAt(state, from, text.length + 1);
}

function closed(text: string, mark?: "code" | "link", block?: string) {
  const state = paragraphState(text, mark, block);
  const end = text.length + 1;
  return closingColonTransaction(state, end, end, ":", []);
}

describe("isEmojiQuery", () => {
  test("needs two letters, English or Bangla", () => {
    expect(isEmojiQuery("sm")).toBe(true);
    expect(isEmojiQuery("হাসি")).toBe(true);
    expect(isEmojiQuery("s")).toBe(false);
    expect(isEmojiQuery("30")).toBe(false);
    expect(isEmojiQuery("//a.test")).toBe(false);
  });
});

describe("emojiAllowedAt", () => {
  test("at the start of a word", () => {
    expect(allowed(":smile")).toBe(true);
    expect(allowed("so :smile")).toBe(true);
    expect(allowed("(:smile")).toBe(true);
  });

  test("never inside a word, a time or a web address", () => {
    expect(allowed("note:smile")).toBe(false);
    expect(allowed("10:ab")).toBe(false);
    expect(allowed("https://a.test/x:ab")).toBe(false);
  });

  test("never in code or links", () => {
    expect(allowed(":smile", "code")).toBe(false);
    expect(allowed(":smile", "link")).toBe(false);
    expect(allowed(":smile", undefined, "codeBlock")).toBe(false);
  });
});

describe("closingColonTransaction", () => {
  test("replaces an exact word with its emoji", () => {
    const found = closed("hi :fire");
    expect(found?.emoji).toBe("🔥");
    expect(found?.transaction.doc.textContent).toBe("hi 🔥");
  });

  test("leaves unknown words, times, code and links alone", () => {
    expect(closed("hi :fir")).toBeNull();
    expect(closed("10:30")).toBeNull();
    expect(closed("note:fire")).toBeNull();
    expect(closed(":fire", "code")).toBeNull();
    expect(closed(":fire", "link")).toBeNull();
    expect(closed(":fire", undefined, "codeBlock")).toBeNull();
  });

  test("only reacts to a colon", () => {
    const state = paragraphState(":fire");
    expect(closingColonTransaction(state, 6, 6, "x", [])).toBeNull();
  });
});
