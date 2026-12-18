import type { Settings } from "./settings-defaults";

const BANGLA = '"Noto Sans Bengali"';

const FONTS: Record<Settings["editorFont"], string> = {
  sans: `-apple-system, BlinkMacSystemFont, "SF Pro Text", ${BANGLA}, sans-serif`,
  serif: `"New York", "Iowan Old Style", Georgia, ${BANGLA}, serif`,
  mono: `"SF Mono", ui-monospace, Menlo, ${BANGLA}, monospace`,
};

const TEXT_SIZES: Record<Settings["textSize"], string> = { small: "15px", default: "16px", large: "18px" };
const LINE_SPACING: Record<Settings["lineSpacing"], string> = { compact: "1.5", default: "1.7", relaxed: "1.9" };
const PAGE_WIDTHS: Record<Settings["pageWidth"], string> = { normal: "760px", wide: "1000px", full: "none" };
const ZOOM: Record<Settings["interfaceSize"], number> = { small: 0.9, default: 1, large: 1.1 };
const SWIPE: Record<Settings["swipeSensitivity"], number> = { low: 1.6, normal: 1, high: 0.6 };

export function editorVariables(settings: Settings): Record<string, string> {
  return {
    "--editor-font": FONTS[settings.editorFont],
    "--editor-size": TEXT_SIZES[settings.textSize],
    "--editor-line": LINE_SPACING[settings.lineSpacing],
    "--page-width": PAGE_WIDTHS[settings.pageWidth],
  };
}

export function interfaceZoom(size: Settings["interfaceSize"]) {
  return ZOOM[size];
}

export function swipeThresholdScale(sensitivity: Settings["swipeSensitivity"]) {
  return SWIPE[sensitivity];
}
