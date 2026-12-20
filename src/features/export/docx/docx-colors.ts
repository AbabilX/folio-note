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

const CELL_TONES: Record<string, string> = {
  gray: "7D8894",
  brown: "A85A2A",
  orange: "E8780F",
  yellow: "E0C020",
  green: "3F9A5C",
  blue: "3A86C8",
  purple: "9A62C8",
  red: "E04848",
};

const CELL_STRENGTH = 0.3;

function mixWithWhite(hex: string): string {
  const channels = [0, 2, 4].map((index) => parseInt(hex.slice(index, index + 2), 16));
  const mixed = channels.map((channel) => Math.round(channel * CELL_STRENGTH + 255 * (1 - CELL_STRENGTH)));
  return mixed.map((channel) => channel.toString(16).padStart(2, "0")).join("").toUpperCase();
}

export function cellFillHex(color: unknown): string | undefined {
  return typeof color === "string" && CELL_TONES[color] ? mixWithWhite(CELL_TONES[color]) : undefined;
}
