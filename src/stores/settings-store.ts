import { create } from "zustand";
import { persist } from "zustand/middleware";
import { DEFAULT_SETTINGS, cleanSettings, type Settings } from "../features/settings/model/settings-defaults";

interface SettingsState extends Settings {
  update: <Key extends keyof Settings>(key: Key, value: Settings[Key]) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      ...DEFAULT_SETTINGS,
      update: (key, value) => set({ [key]: value } as Partial<Settings>),
    }),
    {
      name: "folio-settings",
      version: 1,
      partialize: ({ update: _update, ...settings }) => settings,
      merge: (stored, current) => ({ ...current, ...cleanSettings(stored) }),
    },
  ),
);
