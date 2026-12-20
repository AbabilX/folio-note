import { HugeiconsIcon } from "@hugeicons/react";
import { Settings01Icon } from "@hugeicons/core-free-icons";
import { useApplySettings } from "./apply/use-apply-settings";
import { useBackgroundRunSync } from "./apply/use-background-run";
import { useStartPage } from "./apply/use-start-page";
import { useSettingsMenuEvent } from "./shortcuts/use-settings-menu-event";
import { useSettingsShortcut } from "./shortcuts/use-settings-shortcut";
import { SettingsWindow } from "./settings-window/settings-window";
import { useSettingsWindow } from "./settings-window/window-store";
import "./settings.css";
import "./settings-rows.css";

export function Settings() {
  useApplySettings();
  useStartPage();
  useBackgroundRunSync();
  useSettingsShortcut();
  useSettingsMenuEvent();
  return <SettingsWindow />;
}

export function SettingsGearIcon({ size = 16 }: { size?: number }) {
  return <HugeiconsIcon icon={Settings01Icon} size={size} strokeWidth={1.6} />;
}

export const openSettings = () => useSettingsWindow.getState().show();

export const openProfileSettings = () => useSettingsWindow.getState().show("profile");
