import { parseCover, type PageCover } from "../../editor/page-cover/model/cover";

export type PageFont = "default" | "serif" | "mono";

export interface PageLayout {
  font: PageFont;
  small: boolean;
  full: boolean;
  cover?: PageCover;
}

export const DEFAULT_LAYOUT: PageLayout = { font: "default", small: false, full: false };

const BANGLA = '"Noto Sans Bengali"';

const FONTS: Record<Exclude<PageFont, "default">, string> = {
  serif: `"New York", "Iowan Old Style", Georgia, ${BANGLA}, serif`,
  mono: `"SF Mono", ui-monospace, Menlo, ${BANGLA}, monospace`,
};

const FONT_CHOICES: PageFont[] = ["default", "serif", "mono"];

export function parseLayout(saved: string): PageLayout {
  try {
    const value = JSON.parse(saved) as Partial<PageLayout>;
    return {
      font: FONT_CHOICES.includes(value.font as PageFont) ? (value.font as PageFont) : "default",
      small: value.small === true,
      full: value.full === true,
      cover: parseCover(value.cover),
    };
  } catch {
    return DEFAULT_LAYOUT;
  }
}

export function serializeLayout(layout: PageLayout): string {
  return JSON.stringify(layout);
}

export function layoutVariables(layout: PageLayout): Record<string, string> {
  const variables: Record<string, string> = {};
  if (layout.font !== "default") variables["--editor-font"] = FONTS[layout.font];
  if (layout.small) variables["--editor-size"] = "14px";
  if (layout.full) variables["--page-width"] = "none";
  return variables;
}
