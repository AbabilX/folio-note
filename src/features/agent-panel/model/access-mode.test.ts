import { describe, expect, test } from "bun:test";
import { sessionInfo } from "./fixtures";
import { accessChipModel, contextPercent } from "./access-mode";

describe("accessChipModel", () => {
  test("shows Read only when writes are off", () => {
    expect(accessChipModel(sessionInfo(), false)).toEqual({
      label: "Read only",
      canWrite: false,
      modeName: "Ask",
    });
  });

  test("shows Edit with short mode name when writes are on", () => {
    expect(
      accessChipModel(
        sessionInfo({
          options: [
            {
              id: "mode",
              name: "Permissions",
              category: "mode",
              current: "acceptEdits",
              values: [
                { id: "default", name: "Ask before changes" },
                { id: "acceptEdits", name: "Accept file edits" },
                { id: "plan", name: "Plan only" },
              ],
            },
          ],
        }),
        true,
      ),
    ).toEqual({
      label: "Edit · Auto",
      canWrite: true,
      modeName: "Accept file edits",
    });
  });

  test("shows Plan when plan mode is active", () => {
    expect(
      accessChipModel(
        sessionInfo({
          options: [{ id: "mode", name: "Mode", category: "mode", current: "plan", values: [{ id: "plan", name: "Plan only" }] }],
        }),
        true,
      ),
    ).toEqual({
      label: "Plan",
      canWrite: true,
      modeName: "Plan only",
    });
  });

  test("handles session without mode option", () => {
    expect(accessChipModel(sessionInfo({ options: [] }), true)).toEqual({
      label: "Read & Write",
      canWrite: true,
      modeName: "",
    });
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
