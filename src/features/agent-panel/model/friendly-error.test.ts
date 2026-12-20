import { describe, expect, test } from "bun:test";
import { friendlyError } from "./friendly-error";

describe("friendlyError", () => {
  test("a schema error becomes a short sentence and keeps the raw text as details", () => {
    const raw = "title is required (a string). This tool's input schema was not in your prompt, call ToolSearch first";
    expect(friendlyError(raw)).toEqual({ summary: "The agent sent this step incomplete details. It usually retries on its own.", details: raw });
  });

  test("known cases get their own words", () => {
    expect(friendlyError("revision mismatch: page changed (if_revision 3, now 4)").summary).toBe("The page changed while the agent was working. It needs to read it again.");
    expect(friendlyError("Page 42 not found").summary).toBe("The agent could not find that item.");
    expect(friendlyError("This page is locked").summary).toBe("That page is locked, so it was not changed.");
    expect(friendlyError("Request timed out after 60s").summary).toBe("This step took too long and stopped.");
  });

  test("anything else gets a general sentence; empty stays empty", () => {
    expect(friendlyError("Error: EACCES something odd").summary).toBe("This step did not work.");
    expect(friendlyError("   ")).toEqual({ summary: "", details: "" });
    expect(friendlyError("panic at src/x.rs:4", "The agent stopped.").summary).toBe("The agent stopped.");
  });

  test("a short plain sentence without technical words is shown as it is", () => {
    expect(friendlyError("Claude Code stopped.")).toEqual({ summary: "Claude Code stopped.", details: "" });
  });
});
