export const GRADIENT_NAMES = [
  "dawn",
  "sea",
  "forest",
  "lavender",
  "peach",
  "sand",
  "dusk",
  "mint",
  "rose",
  "slate",
  "meadow",
  "ember",
] as const;

export type GradientName = (typeof GRADIENT_NAMES)[number];

export type PageCover = { kind: "gradient"; name: GradientName } | { kind: "image"; id: string; y: number };

export const MIDDLE = 50;

const ATTACHMENT_ID = /^[A-Za-z0-9_-]{1,100}$/;

export function clampPosition(y: number): number {
  return Math.min(100, Math.max(0, Math.round(y)));
}

export function parseCover(value: unknown): PageCover | undefined {
  if (!value || typeof value !== "object") return undefined;
  const { kind, name, id, y } = value as Record<string, unknown>;
  if (kind === "gradient" && GRADIENT_NAMES.includes(name as GradientName)) return { kind, name: name as GradientName };
  if (kind !== "image" || typeof id !== "string" || !ATTACHMENT_ID.test(id)) return undefined;
  return { kind, id, y: typeof y === "number" && Number.isFinite(y) ? clampPosition(y) : MIDDLE };
}
