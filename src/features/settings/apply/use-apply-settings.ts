import { useEffect, useLayoutEffect, useState } from "react";
import { useSettingsStore } from "../../../stores/settings-store";
import { applyNativeWindow, applySettings } from "./apply-settings";

const DARK_QUERY = "(prefers-color-scheme: dark)";

export function usePrefersDark() {
  const [prefersDark, setPrefersDark] = useState(() => window.matchMedia(DARK_QUERY).matches);

  useEffect(() => {
    const query = window.matchMedia(DARK_QUERY);
    const onChange = () => setPrefersDark(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  return prefersDark;
}

export function useApplySettings() {
  const settings = useSettingsStore();
  const prefersDark = usePrefersDark();

  useLayoutEffect(() => {
    applySettings(settings, prefersDark);
  }, [settings, prefersDark]);

  useEffect(() => {
    applyNativeWindow(settings, prefersDark);
  }, [settings.theme, settings.interfaceSize, prefersDark]);
}
