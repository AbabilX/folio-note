export type PanelSide = "left" | "right";

export interface WidthLimits {
  min: number;
  max: number;
}

export const LIMITS = {
  left: { min: 200, max: 420, initial: 264 },
  right: { min: 300, max: 640, initial: 340 },
};

export const MIN_MAIN_WIDTH = 420;
export const AGENT_CARD_PADDING = 8;
export const KEY_STEP = 16;
const SIDE_GAP = 16;

function clamp(value: number, limits: WidthLimits) {
  return Math.min(limits.max, Math.max(limits.min, Math.round(value)));
}

function outerWidth(side: PanelSide, width: number) {
  return side === "right" ? width + AGENT_CARD_PADDING : width;
}

function limitsWithRoom(side: PanelSide, windowWidth: number, otherOuterWidth: number): WidthLimits {
  const room = windowWidth - MIN_MAIN_WIDTH - SIDE_GAP - otherOuterWidth - (side === "right" ? AGENT_CARD_PADDING : 0);
  const { min, max } = LIMITS[side];
  return { min, max: Math.max(min, Math.min(max, room)) };
}

export function sanitizeWidth(side: PanelSide, value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) return LIMITS[side].initial;
  return clamp(value, LIMITS[side]);
}

interface ResolveInput {
  leftWidth: number;
  rightWidth: number;
  leftOpen: boolean;
  rightOpen: boolean;
  wide: boolean;
  windowWidth: number;
}

export function resolveWidths(input: ResolveInput) {
  const wantedRight = input.wide ? LIMITS.right.max : input.rightWidth;
  const rightRoom = limitsWithRoom("right", input.windowWidth, input.leftOpen ? LIMITS.left.min : 0);
  const right = clamp(wantedRight, rightRoom);
  const leftRoom = limitsWithRoom("left", input.windowWidth, input.rightOpen ? outerWidth("right", right) : 0);
  return { left: clamp(input.leftWidth, leftRoom), right };
}

interface DragInput {
  left: number;
  right: number;
  leftOpen: boolean;
  rightOpen: boolean;
  windowWidth: number;
}

export function dragLimits(side: PanelSide, input: DragInput): WidthLimits {
  const otherSide = side === "left" ? "right" : "left";
  const otherOpen = side === "left" ? input.rightOpen : input.leftOpen;
  const otherWidth = side === "left" ? input.right : input.left;
  return limitsWithRoom(side, input.windowWidth, otherOpen ? outerWidth(otherSide, otherWidth) : 0);
}

export function stepWidth(width: number, direction: 1 | -1, limits: WidthLimits) {
  return clamp(width + direction * KEY_STEP, limits);
}

export function clampToLimits(width: number, limits: WidthLimits) {
  return clamp(width, limits);
}
