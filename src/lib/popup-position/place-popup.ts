export type PopupSide = "below" | "above" | "right" | "left";

export interface PopupAnchor {
  x: number;
  y: number;
  width?: number;
  height?: number;
}

export interface PopupSize {
  width: number;
  height: number;
}

export interface PopupPlacementInput {
  anchor: PopupAnchor;
  popup: PopupSize;
  viewport: PopupSize;
  margin?: number;
  preferred?: PopupSide;
  maxHeightLimit?: number;
}

export interface PopupPlacement {
  top: number;
  left: number;
  maxHeight: number;
  side: PopupSide;
}

const DEFAULT_MARGIN = 8;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
}

function keepsPreferredSide(roomPreferred: number, roomOpposite: number, needed: number) {
  return needed <= roomPreferred || roomPreferred >= roomOpposite;
}

function placeVertically(input: PopupPlacementInput, margin: number): PopupPlacement {
  const { anchor, popup, viewport, maxHeightLimit = Infinity } = input;
  const anchorHeight = anchor.height ?? 0;
  const roomBelow = Math.max(0, viewport.height - margin - (anchor.y + anchorHeight));
  const roomAbove = Math.max(0, anchor.y - margin);
  const wantsBelow = input.preferred !== "above";
  const keepsPreferred = wantsBelow
    ? keepsPreferredSide(roomBelow, roomAbove, popup.height)
    : keepsPreferredSide(roomAbove, roomBelow, popup.height);
  const opensBelow = keepsPreferred === wantsBelow;
  const room = opensBelow ? roomBelow : roomAbove;
  const maxHeight = Math.min(room, maxHeightLimit);
  const height = Math.min(popup.height, maxHeight);
  const rawTop = opensBelow ? anchor.y + anchorHeight : anchor.y - height;
  return {
    top: clamp(rawTop, margin, Math.max(margin, viewport.height - margin - height)),
    left: clamp(anchor.x, margin, Math.max(margin, viewport.width - margin - popup.width)),
    maxHeight,
    side: opensBelow ? "below" : "above",
  };
}

function placeSideways(input: PopupPlacementInput, margin: number): PopupPlacement {
  const { anchor, popup, viewport, maxHeightLimit = Infinity } = input;
  const anchorWidth = anchor.width ?? 0;
  const roomRight = Math.max(0, viewport.width - margin - (anchor.x + anchorWidth));
  const roomLeft = Math.max(0, anchor.x - margin);
  const wantsRight = input.preferred !== "left";
  const keepsPreferred = wantsRight
    ? keepsPreferredSide(roomRight, roomLeft, popup.width)
    : keepsPreferredSide(roomLeft, roomRight, popup.width);
  const opensRight = keepsPreferred === wantsRight;
  const maxHeight = Math.min(Math.max(0, viewport.height - margin * 2), maxHeightLimit);
  const height = Math.min(popup.height, maxHeight);
  const rawLeft = opensRight ? anchor.x + anchorWidth : anchor.x - popup.width;
  return {
    top: clamp(anchor.y, margin, Math.max(margin, viewport.height - margin - height)),
    left: clamp(rawLeft, margin, Math.max(margin, viewport.width - margin - popup.width)),
    maxHeight,
    side: opensRight ? "right" : "left",
  };
}

export function placePopup(input: PopupPlacementInput): PopupPlacement {
  const margin = input.margin ?? DEFAULT_MARGIN;
  const sideways = input.preferred === "right" || input.preferred === "left";
  return sideways ? placeSideways(input, margin) : placeVertically(input, margin);
}
