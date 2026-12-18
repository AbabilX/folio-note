export const COLOR_NAMES = ["gray", "brown", "orange", "yellow", "green", "blue", "purple", "red"] as const;

export type ColorName = (typeof COLOR_NAMES)[number];

export function isColorName(value: unknown): value is ColorName {
  return typeof value === "string" && (COLOR_NAMES as readonly string[]).includes(value);
}

export function cleanColor(value: unknown): ColorName | null {
  return isColorName(value) ? value : null;
}
