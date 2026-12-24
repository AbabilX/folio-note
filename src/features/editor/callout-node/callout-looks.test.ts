import { describe, expect, test } from "bun:test";
import { CALLOUT_LOOKS, DEFAULT_CALLOUT_ICON, lookOf, readMarker } from "./callout-looks";

describe("callout looks", () => {
  test("there are eight and the first is the tip", () => {
    expect(CALLOUT_LOOKS.map((look) => look.icon)).toEqual(["💡", "ℹ️", "✅", "⚠️", "❗", "📌", "❓", "🔥"]);
    expect(DEFAULT_CALLOUT_ICON).toBe("💡");
  });

  test("an icon finds its look with or without the variation selector", () => {
    expect(lookOf("⚠").name).toBe("Warning");
    expect(lookOf("ℹ️").name).toBe("Info");
    expect(lookOf("🔥").name).toBe("Hot");
  });

  test("an unknown icon is a tip", () => {
    expect(lookOf("🎉").name).toBe("Tip");
    expect(lookOf(undefined).name).toBe("Tip");
    expect(lookOf('"><img>').name).toBe("Tip");
  });

  test("a marker is read only when a space, a new line or the end follows", () => {
    expect(readMarker("⚠️ care")).toEqual({ icon: "⚠️", rest: "care" });
    expect(readMarker("⚠ care")).toEqual({ icon: "⚠️", rest: "care" });
    expect(readMarker("❗️\nnow")).toEqual({ icon: "❗", rest: "now" });
    expect(readMarker("📌")).toEqual({ icon: "📌", rest: "" });
    expect(readMarker("📌pin")).toBeNull();
    expect(readMarker("🎉 party")).toBeNull();
    expect(readMarker("plain ⚠️ text")).toBeNull();
  });
});
