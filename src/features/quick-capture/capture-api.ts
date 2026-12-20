import { invoke } from "@tauri-apps/api/core";

export interface QuickCaptureState {
  enabled: boolean;
  shortcut: string;
  space_id: number | null;
  page_name: string;
  error: string | null;
}

export const captureApi = {
  save: (text: string) => invoke<void>("capture_to_inbox", { text }),
  hide: () => invoke<void>("hide_quick_capture"),
  state: () => invoke<QuickCaptureState>("get_quick_capture"),
  setTarget: (spaceId: number | null, pageName: string) => invoke<QuickCaptureState>("set_capture_target", { spaceId, pageName }),
  change: (enabled: boolean, shortcut: string) => invoke<QuickCaptureState>("set_quick_capture", { enabled, shortcut }),
};
