import { describe, expect, test } from "bun:test";
import { sessionInfo } from "./fixtures";
import { ACCESS_MODE_CHOICES, accessChip, accessRows, contextPercent, defaultAfterPick, savedAccessMode, shownAccessMode } from "./access-mode";

describe("ACCESS_MODE_CHOICES", () => {
  test("offers exactly the five modes in order with their descriptions", () => {
    expect(ACCESS_MODE_CHOICES).toEqual([
      { id: "auto", name: "Auto", description: "Runs what it judges lower-risk, blocks the rest, rarely asks" },
      { id: "manual", name: "Manual", description: "Asks before edits and most commands" },
      { id: "accept_edits", name: "Accept edits", description: "Edits and deletes notes without asking" },
      { id: "plan", name: "Plan", description: "Explores and presents a plan before editing" },
      { id: "bypass", name: "Bypass permissions", description: "Runs even dangerous commands without asking" },
    ]);
  });
});

describe("accessRows", () => {
  test("marks the active mode and disables what the agent lacks", () => {
    const session = sessionInfo({ access_mode: "plan", access_modes: ["auto", "manual", "accept_edits", "plan"] });
    const rows = accessRows(session, "plan", "Antigravity");
    expect(rows.map((row) => row.checked)).toEqual([false, false, false, true, false]);
    expect(rows[4]).toMatchObject({ id: "bypass", disabled: true, note: "Not supported by Antigravity" });
    expect(rows[0]).toMatchObject({ disabled: false, note: "" });
  });

  test("before a session starts every mode can be picked", () => {
    const rows = accessRows(null, "manual", "Claude Code");
    expect(rows.every((row) => !row.disabled)).toBe(true);
    expect(rows[1].checked).toBe(true);
  });
});

describe("accessChip", () => {
  test("shows the mode name and warns for bypass", () => {
    expect(accessChip("auto")).toEqual({ label: "Auto", warning: false });
    expect(accessChip("accept_edits")).toEqual({ label: "Accept edits", warning: false });
    expect(accessChip("bypass")).toEqual({ label: "Bypass permissions", warning: true });
  });
});

describe("shownAccessMode", () => {
  test("the live session wins, then the thread, then the default", () => {
    expect(shownAccessMode(sessionInfo({ access_mode: "plan" }), "auto", "manual")).toBe("plan");
    expect(shownAccessMode(null, "auto", "manual")).toBe("auto");
    expect(shownAccessMode(null, undefined, "accept_edits")).toBe("accept_edits");
  });
});

describe("savedAccessMode", () => {
  test("reads the saved mode and migrates the old notes switch", () => {
    expect(savedAccessMode({ accessMode: "plan" })).toBe("plan");
    expect(savedAccessMode({ allowWrites: true })).toBe("accept_edits");
    expect(savedAccessMode({ allowWrites: false })).toBe("manual");
    expect(savedAccessMode({ accessMode: "root" })).toBe("manual");
    expect(savedAccessMode({})).toBe("manual");
  });
});

describe("defaultAfterPick", () => {
  test("a picked mode becomes the default for new threads, except bypass", () => {
    expect(defaultAfterPick("plan", "manual")).toBe("plan");
    expect(defaultAfterPick("bypass", "auto")).toBe("auto");
  });
});

describe("contextPercent", () => {
  test("computes bounded percentage when both used and size exist", () => {
    expect(contextPercent(undefined)).toBeNull();
    expect(contextPercent({ context_used: 50000 })).toBeNull();
    expect(contextPercent({ context_used: 50000, context_size: 200000 })).toBe(25);
    expect(contextPercent({ context_used: 250000, context_size: 200000 })).toBe(100);
  });
});
