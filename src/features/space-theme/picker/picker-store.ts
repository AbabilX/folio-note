import { create } from "zustand";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useThemeDraft } from "../apply/draft-store";
import { parseSpaceTheme } from "../model/space-theme";

export interface PickerPoint {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

interface PickerState {
  at: PickerPoint | null;
  close: (keep: boolean) => void;
}

export const usePickerStore = create<PickerState>((set) => ({
  at: null,
  close: (keep) => {
    const draft = useThemeDraft.getState();
    if (keep) draft.save();
    else draft.cancel();
    set({ at: null });
  },
}));

export function openThemePicker(spaceId: number, at: PickerPoint) {
  const spaces = useSpacesStore.getState();
  const space = spaces.spaces.find((item) => item.id === spaceId);
  if (!space) return;
  spaces.switchTo(spaceId);
  useThemeDraft.getState().start(spaceId, parseSpaceTheme(space.theme));
  usePickerStore.setState({ at });
}
