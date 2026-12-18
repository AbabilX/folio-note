import { HugeiconsIcon } from "@hugeicons/react";
import { Settings01Icon } from "@hugeicons/core-free-icons";
import { useApplySettings } from "./apply/use-apply-settings";
import { useStartPage } from "./apply/use-start-page";
import { useSettingsShortcut } from "./shortcuts/use-settings-shortcut";
import { SettingsWindow } from "./settings-window/settings-window";
import { useSettingsWindow } from "./settings-window/window-store";
import "./settings.css";
import "./settings-rows.css";

export function Settings() {
  useApplySettings();
  useStartPage();
  useSettingsShortcut();
  return <SettingsWindow />;
}

export function SettingsGearIcon({ size = 16 }: { size?: number }) {
  return <HugeiconsIcon icon={Settings01Icon} size={size} strokeWidth={1.6} />;
}

export const openSettings = () => useSettingsWindow.getState().show();
