export const SETTING_CHOICES = {
  theme: ["system", "light", "dark", "black", "paper", "nord", "rose"],
  accent: ["blue", "purple", "pink", "red", "orange", "green", "teal", "graphite"],
  sidebarStyle: ["gradient", "plain"],
  interfaceSize: ["small", "default", "large"],
  startIn: ["last-page", "home"],
  editorFont: ["sans", "serif", "mono"],
  textSize: ["small", "default", "large"],
  lineSpacing: ["compact", "default", "relaxed"],
  pageWidth: ["normal", "wide", "full"],
  swipeSensitivity: ["low", "normal", "high"],
  foldersOnStart: ["remember", "collapsed"],
  agent: ["claude", "gemini", "codex", "cursor", "other"],
} as const;

type Choices = typeof SETTING_CHOICES;

export type ThemeChoice = Choices["theme"][number];
export type AgentId = Choices["agent"][number];

export type Settings = { [Key in keyof Choices]: Choices[Key][number] } & {
  reduceMotion: boolean;
  openingGlance: boolean;
  startupSound: boolean;
  spellCheck: boolean;
  showSavedLabel: boolean;
  smartPaste: boolean;
  swipeEnabled: boolean;
  showSpaceDots: boolean;
  keepRunningInBackground: boolean;
};

export const DEFAULT_SETTINGS: Settings = {
  theme: "system",
  accent: "blue",
  sidebarStyle: "gradient",
  interfaceSize: "default",
  startIn: "last-page",
  editorFont: "sans",
  textSize: "default",
  lineSpacing: "default",
  pageWidth: "normal",
  swipeSensitivity: "normal",
  foldersOnStart: "collapsed",
  agent: "claude",
  reduceMotion: false,
  openingGlance: true,
  startupSound: true,
  spellCheck: true,
  showSavedLabel: true,
  smartPaste: true,
  swipeEnabled: true,
  showSpaceDots: true,
  keepRunningInBackground: true,
};

export function cleanSettings(raw: unknown): Settings {
  const stored = typeof raw === "object" && raw !== null ? (raw as Record<string, unknown>) : {};
  const settings: Record<string, unknown> = {};
  for (const [key, fallback] of Object.entries(DEFAULT_SETTINGS)) {
    settings[key] = isAllowed(key, stored[key], fallback) ? stored[key] : fallback;
  }
  return settings as Settings;
}

function isAllowed(key: string, value: unknown, fallback: unknown) {
  if (typeof fallback === "boolean") return typeof value === "boolean";
  const choices = (SETTING_CHOICES as Record<string, readonly string[]>)[key];
  return typeof value === "string" && choices.includes(value);
}
