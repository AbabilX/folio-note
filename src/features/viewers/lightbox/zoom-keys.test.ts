import { expect, test } from "bun:test";
import { zoomKeyAction } from "./zoom-keys";

test("plus, minus and zero", () => {
  expect(zoomKeyAction({ key: "+" })).toBe("in");
  expect(zoomKeyAction({ key: "=" })).toBe("in");
  expect(zoomKeyAction({ key: "-" })).toBe("out");
  expect(zoomKeyAction({ key: "0" })).toBe("fit");
  expect(zoomKeyAction({ key: "a" })).toBeNull();
});

test("keys typed into a field are not zoom keys", () => {
  expect(zoomKeyAction({ key: "+", target: { tagName: "INPUT" } })).toBeNull();
  expect(zoomKeyAction({ key: "-", target: { tagName: "DIV", isContentEditable: true } })).toBeNull();
});
