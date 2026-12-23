import { expect, test } from "bun:test";
import { parseLastViews } from "./last-view";

test("reads only whole numbers and survives damage", () => {
  expect(parseLastViews('{"1":5,"2":"x","3":null}')).toEqual({ 1: 5 });
  for (const raw of [null, "", "[1]", "null", "{oops"]) expect(parseLastViews(raw)).toEqual({});
});
