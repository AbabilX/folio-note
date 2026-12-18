import { describe, expect, test } from "bun:test";
import { jumpDirection } from "./changed-jump";

const view = { top: 100, bottom: 600 };

describe("jumpDirection", () => {
  test("a block inside the view needs no jump", () => expect(jumpDirection({ top: 200, bottom: 240 }, view)).toBeNull());
  test("a block partly visible needs no jump", () => expect(jumpDirection({ top: 580, bottom: 640 }, view)).toBeNull());
  test("a block under the view is below", () => expect(jumpDirection({ top: 700, bottom: 740 }, view)).toBe("below"));
  test("a block over the view is above", () => expect(jumpDirection({ top: 10, bottom: 90 }, view)).toBe("above"));
});
