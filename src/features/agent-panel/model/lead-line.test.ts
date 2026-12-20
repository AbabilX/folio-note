import { describe, expect, test } from "bun:test";
import { splitLeadLine } from "./lead-line";

describe("splitLeadLine", () => {
  test("a short status line the model wrote before its answer is split off", () => {
    expect(splitLeadLine("muradianmode ask...\n\nWelcome, **Murad**. Your quest log is open.")).toEqual({
      lead: "muradianmode ask…",
      body: "Welcome, **Murad**. Your quest log is open.",
    });
    expect(splitLeadLine("muradianmode implemtns…\n\nDone.").lead).toBe("muradianmode implemtns…");
  });

  test("normal answers are left alone", () => {
    expect(splitLeadLine("Here is the plan.\n\n1. Read the page")).toEqual({ lead: "", body: "Here is the plan.\n\n1. Read the page" });
    expect(splitLeadLine("# Title...\n\nBody")).toEqual({ lead: "", body: "# Title...\n\nBody" });
    expect(splitLeadLine("Loading...")).toEqual({ lead: "", body: "Loading..." });
    expect(splitLeadLine("Wait... let me check the page and come back with a longer explanation of it.\n\nok").lead).toBe("");
  });
});
