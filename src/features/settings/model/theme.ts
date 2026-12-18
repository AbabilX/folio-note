import type { ThemeChoice } from "./settings-defaults";

export type ThemeId = Exclude<ThemeChoice, "system">;

export interface ThemeInfo {
  id: ThemeChoice;
  name: string;
  preview: { sidebar: string; page: string; text: string; line: string };
}

export const THEMES: ThemeInfo[] = [
  { id: "system", name: "System", preview: { sidebar: "#34407e", page: "#ffffff", text: "#1d2130", line: "#e5e7ec" } },
  { id: "light", name: "Light", preview: { sidebar: "#34407e", page: "#ffffff", text: "#1d2130", line: "#e5e7ec" } },
  { id: "dark", name: "Dark", preview: { sidebar: "#262a3f", page: "#1f2126", text: "#e8eaef", line: "#2f3239" } },
  { id: "black", name: "Black", preview: { sidebar: "#000000", page: "#000000", text: "#f2f2f2", line: "#161616" } },
  { id: "paper", name: "Paper", preview: { sidebar: "#7a5b3e", page: "#fbf6ec", text: "#3b2f22", line: "#e8dcc6" } },
  { id: "nord", name: "Nord", preview: { sidebar: "#2b3240", page: "#2e3440", text: "#e5e9f0", line: "#434c5e" } },
  { id: "rose", name: "Rose", preview: { sidebar: "#b0607a", page: "#fffafb", text: "#3a2730", line: "#f2dde3" } },
];

const DARK_THEMES: ThemeId[] = ["dark", "black", "nord"];

export function resolveTheme(choice: ThemeChoice, prefersDark: boolean): ThemeId {
  if (choice === "system") return prefersDark ? "dark" : "light";
  return choice;
}

export function isDarkTheme(theme: ThemeId) {
  return DARK_THEMES.includes(theme);
}
