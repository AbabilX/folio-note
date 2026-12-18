import { describe, expect, test } from "bun:test";
import { chromeStyle, grainImage } from "./chrome-style";

describe("grainImage", () => {
  test("no grain draws nothing", () => {
    expect(grainImage(0)).toBe("none");
  });

  test("grain becomes an inline svg noise", () => {
    const image = decodeURIComponent(grainImage(1));
    expect(image.startsWith('url("data:image/svg+xml,')).toBe(true);
    expect(image).toContain("feTurbulence");
    expect(image).toContain("opacity='0.32'");
  });
});

describe("chromeStyle", () => {
  test("gives three stops, an angle and a tone", () => {
    const style = chromeStyle({ mode: "light", colors: ["#ffffff"], grain: 0, angle: 0.25 }, "light");
    expect(style.variables["--chrome-1"]).toBe("#f0f0f0");
    expect(style.variables["--chrome-3"]).toBe("#f0f0f0");
    expect(style.variables["--chrome-angle"]).toBe("90deg");
    expect(style.variables["--chrome-grain"]).toBe("none");
    expect(style.tone).toBe("dark");
  });
});
