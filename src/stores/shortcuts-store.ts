import { create } from "zustand";
import { persist } from "zustand/middleware";
import { findAction, type ShortcutActionId } from "../lib/shortcuts/actions";
import { DISABLED, cleanOverrides, type ShortcutOverrides } from "../lib/shortcuts/bindings";
import { normalizeCombo } from "../lib/shortcuts/combo";

interface ShortcutsState {
  overrides: ShortcutOverrides;
  recording: boolean;
  setCombo: (id: ShortcutActionId, combo: string) => void;
  disable: (id: ShortcutActionId) => void;
  resetOne: (id: ShortcutActionId) => void;
  resetAll: () => void;
  setRecording: (recording: boolean) => void;
}

function withoutId(overrides: ShortcutOverrides, id: ShortcutActionId) {
  const { [id]: _removed, ...rest } = overrides;
  return rest;
}

export const useShortcutsStore = create<ShortcutsState>()(
  persist(
    (set) => ({
      overrides: {},
      recording: false,
      setCombo: (id, combo) =>
        set((state) => {
          const normalized = normalizeCombo(combo);
          if (!normalized) return state;
          const isDefault = findAction(id)?.defaultCombo === normalized;
          return { overrides: isDefault ? withoutId(state.overrides, id) : { ...state.overrides, [id]: normalized } };
        }),
      disable: (id) => set((state) => ({ overrides: { ...state.overrides, [id]: DISABLED } })),
      resetOne: (id) => set((state) => ({ overrides: withoutId(state.overrides, id) })),
      resetAll: () => set({ overrides: {} }),
      setRecording: (recording) => set({ recording }),
    }),
    {
      name: "folio-shortcuts",
      version: 1,
      partialize: ({ overrides }) => ({ overrides }),
      merge: (stored, current) => ({ ...current, overrides: cleanOverrides((stored as { overrides?: unknown } | undefined)?.overrides) }),
    },
  ),
);
