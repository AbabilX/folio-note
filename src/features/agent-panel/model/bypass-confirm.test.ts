import { describe, expect, test } from "bun:test";
import { needsBypassConfirm, rememberBypassConfirmed, startingAccessMode } from "./bypass-confirm";

describe("bypass confirm", () => {
  test("a thread saved in bypass starts in manual until bypass is confirmed this run", () => {
    expect(startingAccessMode("bypass", "auto")).toBe("manual");
    expect(startingAccessMode(undefined, "plan")).toBe("plan");
    expect(startingAccessMode("accept_edits", "plan")).toBe("accept_edits");
  });

  test("only the first bypass pick of an app run asks", () => {
    expect(needsBypassConfirm("auto")).toBe(false);
    expect(needsBypassConfirm("bypass")).toBe(true);
    expect(needsBypassConfirm("bypass")).toBe(true);
    rememberBypassConfirmed();
    expect(needsBypassConfirm("bypass")).toBe(false);
  });
});
