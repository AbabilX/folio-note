import { describe, expect, test } from "bun:test";
import { DEFAULT_SETTINGS, cleanSettings } from "./settings-defaults";

describe("cleanSettings", () => {
  test("anything that is not an object gives the defaults", () => {
    expect(cleanSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(cleanSettings("dark")).toEqual(DEFAULT_SETTINGS);
    expect(cleanSettings(undefined)).toEqual(DEFAULT_SETTINGS);
  });

  test("keeps valid values", () => {
    const settings = cleanSettings({ theme: "black", spellCheck: false, pageWidth: "wide" });
    expect(settings.theme).toBe("black");
    expect(settings.spellCheck).toBe(false);
    expect(settings.pageWidth).toBe("wide");
  });

  test("a bad value falls back to its default", () => {
    const settings = cleanSettings({ theme: "neon", reduceMotion: "yes", accent: 4 });
    expect(settings.theme).toBe(DEFAULT_SETTINGS.theme);
    expect(settings.reduceMotion).toBe(DEFAULT_SETTINGS.reduceMotion);
    expect(settings.accent).toBe(DEFAULT_SETTINGS.accent);
  });

  test("drops unknown keys", () => {
    const settings = cleanSettings({ apiKey: "secret", theme: "nord" }) as unknown as Record<string, unknown>;
    expect(settings.apiKey).toBeUndefined();
    expect(settings.theme).toBe("nord");
  });

  test("defaults follow the system theme and keep swipe on", () => {
    expect(DEFAULT_SETTINGS.theme).toBe("system");
    expect(DEFAULT_SETTINGS.swipeEnabled).toBe(true);
    expect(DEFAULT_SETTINGS.smartPaste).toBe(true);
    expect(DEFAULT_SETTINGS.openingGlance).toBe(true);
    expect(DEFAULT_SETTINGS.startupSound).toBe(true);
  });

  test("keeps valid startup presentation toggles and rejects bad ones", () => {
    const kept = cleanSettings({ openingGlance: false, startupSound: false });
    expect(kept.openingGlance).toBe(false);
    expect(kept.startupSound).toBe(false);
    const bad = cleanSettings({ openingGlance: "no", startupSound: 1 });
    expect(bad.openingGlance).toBe(true);
    expect(bad.startupSound).toBe(true);
  });

  test("background run is on by default and only accepts true or false", () => {
    expect(DEFAULT_SETTINGS.keepRunningInBackground).toBe(true);
    expect(cleanSettings({ keepRunningInBackground: false }).keepRunningInBackground).toBe(false);
    expect(cleanSettings({ keepRunningInBackground: "no" }).keepRunningInBackground).toBe(true);
  });
});
