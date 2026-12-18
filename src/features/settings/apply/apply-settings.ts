import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWebview } from "@tauri-apps/api/webview";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { accentColor, softColor } from "../model/accents";
import { editorVariables, interfaceZoom } from "../model/editor-style";
import type { Settings } from "../model/settings-defaults";
import { isDarkTheme, resolveTheme } from "../model/theme";

export function applySettings(settings: Settings, prefersDark: boolean) {
  const root = document.documentElement;
  const theme = resolveTheme(settings.theme, prefersDark);
  const accent = accentColor(settings.accent);

  root.dataset.theme = theme;
  root.dataset.sidebar = settings.sidebarStyle;
  root.dataset.savedLabel = settings.showSavedLabel ? "on" : "off";
  root.classList.toggle("reduce-motion", settings.reduceMotion);
  root.spellcheck = settings.spellCheck;
  root.style.setProperty("--accent", accent);
  root.style.setProperty("--accent-soft", softColor(accent, isDarkTheme(theme) ? 0.22 : 0.12));
  for (const [name, value] of Object.entries(editorVariables(settings))) {
    root.style.setProperty(name, value);
  }
}

export function applyNativeWindow(settings: Settings, prefersDark: boolean) {
  if (!isTauri()) return;
  const theme = resolveTheme(settings.theme, prefersDark);
  const nativeTheme = settings.theme === "system" ? null : isDarkTheme(theme) ? "dark" : "light";
  getCurrentWindow().setTheme(nativeTheme).catch(() => {});
  getCurrentWebview().setZoom(interfaceZoom(settings.interfaceSize)).catch(() => {});
}
