import { create } from "zustand";

interface PickerState {
  open: boolean;
  show: () => void;
  hide: () => void;
}

export const useTemplatePickerStore = create<PickerState>((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));

export function openTemplatePicker() {
  useTemplatePickerStore.getState().show();
}
