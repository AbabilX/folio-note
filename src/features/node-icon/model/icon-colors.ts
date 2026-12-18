export const ICON_COLORS = [
  { name: "gray", css: "#8b919b" },
  { name: "red", css: "#e5484d" },
  { name: "orange", css: "#f2711c" },
  { name: "yellow", css: "#d9a400" },
  { name: "green", css: "#30a46c" },
  { name: "teal", css: "#12a594" },
  { name: "blue", css: "#3e8ef7" },
  { name: "purple", css: "#8e4ec6" },
  { name: "pink", css: "#d6409f" },
  { name: "brown", css: "#a07553" },
] as const;

export type IconColorName = (typeof ICON_COLORS)[number]["name"];

export const DEFAULT_ICON_COLOR: IconColorName = "gray";

export function isIconColor(value: string): value is IconColorName {
  return ICON_COLORS.some((color) => color.name === value);
}

export function colorCss(name: IconColorName): string {
  return ICON_COLORS.find((color) => color.name === name)?.css ?? ICON_COLORS[0].css;
}
