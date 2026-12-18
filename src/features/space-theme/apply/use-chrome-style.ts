import { useLayoutEffect, useMemo, type CSSProperties } from "react";
import { useSettingsStore } from "../../../stores/settings-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { usePrefersDark } from "../../settings/apply/use-apply-settings";
import { resolveTheme } from "../../settings/model/theme";
import { appThemeKind } from "../model/adapt-colors";
import { chromeStyle } from "../model/chrome-style";
import { parseSpaceTheme } from "../model/space-theme";
import { useThemeDraft } from "./draft-store";

function useActiveTheme() {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const draftSpaceId = useThemeDraft((state) => state.spaceId);
  const draftTheme = useThemeDraft((state) => state.theme);
  const stored = spaces.find((space) => space.id === activeSpaceId)?.theme ?? "";
  const savedTheme = useMemo(() => parseSpaceTheme(stored), [stored]);
  return draftTheme && draftSpaceId === activeSpaceId ? draftTheme : savedTheme;
}

export function useAppThemeKind() {
  const themeChoice = useSettingsStore((state) => state.theme);
  const prefersDark = usePrefersDark();
  return appThemeKind(resolveTheme(themeChoice, prefersDark));
}

export function useChromeStyle(): CSSProperties {
  const theme = useActiveTheme();
  const appKind = useAppThemeKind();
  const style = useMemo(() => chromeStyle(theme, appKind), [theme, appKind]);

  useLayoutEffect(() => {
    document.documentElement.dataset.chromeTone = style.tone;
  }, [style.tone]);

  return style.variables as CSSProperties;
}
