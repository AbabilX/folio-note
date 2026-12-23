import { describe, expect, test } from "bun:test";
import { opensBeside } from "./open-page";

const click = (metaKey: boolean, ctrlKey: boolean) => ({ metaKey, ctrlKey });

describe("opensBeside", () => {
  test("a plain click opens beside, a Mod click in the main pane", () => {
    expect(opensBeside(click(false, false), true)).toBe(true);
    expect(opensBeside(click(true, false), true)).toBe(false);
    expect(opensBeside(click(false, true), true)).toBe(true);
    expect(opensBeside(click(false, true), false)).toBe(false);
  });
});
