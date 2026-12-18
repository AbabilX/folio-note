import { afterEach, beforeEach, describe, expect, it, spyOn } from "bun:test";
import { useSettingsWindow } from "./window-store";

let now = 1000;

beforeEach(() => {
  now = 1000;
  spyOn(Date, "now").mockImplementation(() => now);
  useSettingsWindow.setState({ open: false, section: "general", openedAt: 0 });
});

afterEach(() => {
  spyOn(Date, "now").mockRestore();
});

describe("settings window", () => {
  it("show opens it and showing again keeps it open", () => {
    useSettingsWindow.getState().show();
    useSettingsWindow.getState().show();
    expect(useSettingsWindow.getState().open).toBe(true);
  });

  it("a toggle right after show does not close it", () => {
    useSettingsWindow.getState().show();
    now += 50;
    useSettingsWindow.getState().toggle();
    expect(useSettingsWindow.getState().open).toBe(true);
  });

  it("a toggle later closes it", () => {
    useSettingsWindow.getState().show();
    now += 1000;
    useSettingsWindow.getState().toggle();
    expect(useSettingsWindow.getState().open).toBe(false);
  });

  it("toggle opens it when closed", () => {
    useSettingsWindow.getState().toggle();
    expect(useSettingsWindow.getState().open).toBe(true);
  });
});
