import { describe, expect, test } from "bun:test";
import { headlessEditor, paragraph } from "../table/headless-editor";
import { dateChangeTransaction } from "./date-edit";

function changed(text: string, next: string | null, from: number, date = "2026-12-30") {
  return dateChangeTransaction(headlessEditor(paragraph(text)).state, { from, date }, next)?.doc.textContent ?? null;
}

describe("changing a date from its chip", () => {
  test("writes the new date in place", () => {
    expect(changed("Pay @2026-12-30 now", "2027-01-05", 5)).toBe("Pay @2027-01-05 now");
  });

  test("removing also takes the spare space", () => {
    expect(changed("Pay @2026-12-30", null, 5)).toBe("Pay");
    expect(changed("Pay @2026-12-30 now", null, 5)).toBe("Pay now");
    expect(changed("@2026-12-30 now", null, 1)).toBe("now");
    expect(changed("(@2026-12-30)", null, 2)).toBe("()");
  });

  test("does nothing when the text there is no longer that date", () => {
    expect(changed("Pay @2026-12-31", "2027-01-05", 5)).toBeNull();
    expect(changed("Pay", null, 40)).toBeNull();
  });
});
