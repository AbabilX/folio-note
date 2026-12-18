import { describe, expect, test } from "bun:test";
import { PIN_LENGTH, digitsOnly, isFullPin, waitText } from "./pin-input";

describe("digitsOnly", () => {
  test("keeps ASCII digits and drops everything else", () => {
    expect(digitsOnly("1a2 3-4")).toBe("1234");
    expect(digitsOnly("১২৩৪")).toBe("");
  });

  test("never keeps more than a PIN", () => {
    expect(digitsOnly("123456")).toHaveLength(PIN_LENGTH);
  });
});

describe("isFullPin", () => {
  test("needs exactly four digits", () => {
    expect(isFullPin("1234")).toBe(true);
    expect(isFullPin("123")).toBe(false);
  });
});

describe("waitText", () => {
  test("shows seconds under a minute and minutes after", () => {
    expect(waitText(29_100)).toBe("Try again in 30s");
    expect(waitText(120_000)).toBe("Try again in 2m 0s");
    expect(waitText(0)).toBe("");
  });
});
