import { describe, expect, test } from "bun:test";
import { DEFAULT_SPACE_THEME, parseSpaceTheme } from "./space-theme";

describe("parseSpaceTheme", () => {
  test("empty or broken text gives the default", () => {
    expect(parseSpaceTheme("")).toEqual(DEFAULT_SPACE_THEME);
    expect(parseSpaceTheme("{not json")).toEqual(DEFAULT_SPACE_THEME);
    expect(parseSpaceTheme("null")).toEqual(DEFAULT_SPACE_THEME);
  });

  test("keeps a valid theme and drops unknown fields", () => {
    const raw = '{"mode":"dark","colors":["#AABBCC","#112233"],"grain":0.3,"angle":0.25,"extra":"x"}';
    expect(parseSpaceTheme(raw)).toEqual({ mode: "dark", colors: ["#aabbcc", "#112233"], grain: 0.3, angle: 0.25 });
  });

  test("refuses colors that could carry css", () => {
    const raw = '{"mode":"auto","colors":["red;background:url(x)"],"grain":0,"angle":0}';
    expect(parseSpaceTheme(raw)).toEqual(DEFAULT_SPACE_THEME);
  });

  test("refuses too many colors and unknown modes", () => {
    expect(parseSpaceTheme('{"mode":"auto","colors":["#000000","#000000","#000000","#000000"],"grain":0,"angle":0}')).toEqual(DEFAULT_SPACE_THEME);
    expect(parseSpaceTheme('{"mode":"neon","colors":["#000000"],"grain":0,"angle":0}')).toEqual(DEFAULT_SPACE_THEME);
  });

  test("clamps numbers", () => {
    const theme = parseSpaceTheme('{"mode":"light","colors":["#000000"],"grain":7,"angle":"x"}');
    expect(theme.grain).toBe(1);
    expect(theme.angle).toBe(0);
  });
});
