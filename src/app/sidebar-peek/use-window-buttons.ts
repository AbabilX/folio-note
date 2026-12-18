import { invoke, isTauri } from "@tauri-apps/api/core";
import { useEffect } from "react";

export function useWindowButtons(visible: boolean) {
  useEffect(() => {
    if (!isTauri()) return;
    invoke("set_window_buttons_visible", { visible }).catch(() => {});
  }, [visible]);
}
