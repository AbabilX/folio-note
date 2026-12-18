const TEXT_COLORS: Record<string, string> = {
  gray: "787774",
  brown: "9F6B53",
  orange: "D9730D",
  yellow: "CB912F",
  green: "448361",
  blue: "337EA9",
  purple: "9065B0",
  red: "D44C47",
};

type HighlightName = "lightGray" | "darkYellow" | "yellow" | "green" | "cyan" | "magenta" | "red";

const HIGHLIGHT_NAMES: Record<string, HighlightName> = {
  gray: "lightGray",
  brown: "darkYellow",
  orange: "yellow",
  yellow: "yellow",
  green: "green",
  blue: "cyan",
  purple: "magenta",
  red: "red",
};

export function textColorHex(color: unknown): string | undefined {
  return typeof color === "string" ? TEXT_COLORS[color] : undefined;
}

export function highlightName(color: unknown): HighlightName {
  return (typeof color === "string" && HIGHLIGHT_NAMES[color]) || "yellow";
}
