export type LiquidSize = "xs" | "sm" | "md" | "lg";

export const HALF_LEVEL = 0.5;
const DEFAULT_LABEL = "Working";

export function isKnownProgress(value: number | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function clampLevel(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

export function fractionOf(done: number, total: number): number | undefined {
  if (!(total > 0)) return undefined;
  return clampLevel(done / total);
}

export function restingLevel(value: number | undefined): number {
  return isKnownProgress(value) ? clampLevel(value) : HALF_LEVEL;
}

export interface LiquidAria {
  role: "progressbar";
  "aria-label": string;
  "aria-busy"?: true;
  "aria-valuemin"?: number;
  "aria-valuemax"?: number;
  "aria-valuenow"?: number;
}

export function liquidAria(value: number | undefined, label: string | undefined): LiquidAria {
  const name = label ?? DEFAULT_LABEL;
  if (!isKnownProgress(value)) return { role: "progressbar", "aria-busy": true, "aria-label": name };
  return {
    role: "progressbar",
    "aria-valuemin": 0,
    "aria-valuemax": 100,
    "aria-valuenow": Math.round(clampLevel(value) * 100),
    "aria-label": name,
  };
}
