import { describe, expect, test } from "bun:test";
import { THEMES, isDarkTheme, resolveTheme } from "./theme";

describe("resolveTheme", () => {
  test("system follows the computer", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });

  test("a picked theme ignores the computer", () => {
    expect(resolveTheme("black", false)).toBe("black");
    expect(resolveTheme("paper", true)).toBe("paper");
  });
});

describe("themes", () => {
  test("at least six themes plus system", () => {
    expect(THEMES.filter((theme) => theme.id !== "system").length).toBeGreaterThanOrEqual(6);
    expect(THEMES[0].id).toBe("system");
  });

  test("knows which themes are dark", () => {
    expect(isDarkTheme("dark")).toBe(true);
    expect(isDarkTheme("black")).toBe(true);
    expect(isDarkTheme("nord")).toBe(true);
    expect(isDarkTheme("light")).toBe(false);
    expect(isDarkTheme("rose")).toBe(false);
  });
});
