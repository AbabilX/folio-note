import { describe, expect, test } from "bun:test";
import { MAX_NAME_LENGTH, initialOf, nameProblem } from "./profile-name";

describe("nameProblem", () => {
  test("a blank name needs typing", () => {
    expect(nameProblem("   ")).toBe("Please type your name");
  });

  test("a name longer than the limit is refused", () => {
    expect(nameProblem("a".repeat(MAX_NAME_LENGTH + 1))).toContain("40");
    expect(nameProblem("ক".repeat(MAX_NAME_LENGTH))).toBeNull();
  });

  test("a Bangla name is fine", () => {
    expect(nameProblem(" মুরাদ ")).toBeNull();
  });
});

describe("initialOf", () => {
  test("takes the first letter in upper case", () => {
    expect(initialOf(" ada")).toBe("A");
    expect(initialOf("মুরাদ")).toBe("ম");
    expect(initialOf("")).toBe("?");
  });
});
