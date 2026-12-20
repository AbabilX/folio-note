import { describe, expect, test } from "bun:test";
import { cleanReply } from "./clean-reply";

describe("cleanReply", () => {
  test("takes the text inside the replacement tags", () => {
    expect(cleanReply("Sure!\n<replacement>\nShort text\n</replacement>\nDone.")).toBe("Short text");
  });

  test("uses the last replacement block when there are several", () => {
    expect(cleanReply("<replacement>one</replacement> then <replacement>two</replacement>")).toBe("two");
  });

  test("accepts a reply where the closing tag is missing", () => {
    expect(cleanReply("<replacement>\nHalf done")).toBe("Half done");
  });

  test("returns the whole reply when there are no tags", () => {
    expect(cleanReply("  Plain answer \n")).toBe("Plain answer");
  });

  test("strips a code fence that wraps the whole reply", () => {
    expect(cleanReply("```markdown\n# Title\n\nBody\n```")).toBe("# Title\n\nBody");
    expect(cleanReply("<replacement>\n```md\n- a\n- b\n```\n</replacement>")).toBe("- a\n- b");
  });

  test("keeps a code block that is only part of the reply", () => {
    const reply = "Use this:\n\n```js\nlet a = 1;\n```";
    expect(cleanReply(reply)).toBe(reply);
  });

  test("keeps a real code block when the selection is code", () => {
    expect(cleanReply("```js\nlet a = 1;\n```", { selectionIsFenced: true })).toBe("```js\nlet a = 1;\n```");
  });

  test("returns an empty string for an empty reply", () => {
    expect(cleanReply("   ")).toBe("");
    expect(cleanReply("<replacement></replacement>")).toBe("");
  });
});
