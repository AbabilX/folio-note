import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UpdateSettingsState {
  checkAutomatically: boolean;
  setCheckAutomatically: (checkAutomatically: boolean) => void;
}

export const useUpdateSettingsStore = create<UpdateSettingsState>()(
  persist(
    (set) => ({
      checkAutomatically: true,
      setCheckAutomatically: (checkAutomatically) => set({ checkAutomatically }),
    }),
    { name: "folio-update-settings", version: 1 },
  ),
);
