import { expect, test } from "bun:test";
import { calculationText } from "./calculation-text";

test("a result is short and never shows NaN", () => {
  expect(calculationText("sum", 1234.5)).toBe("1234.5");
  expect(calculationText("average", 10 / 3)).toBe("3.33");
  expect(calculationText("percent_filled", 40)).toBe("40%");
  expect(calculationText("sum", null)).toBe("–");
});
