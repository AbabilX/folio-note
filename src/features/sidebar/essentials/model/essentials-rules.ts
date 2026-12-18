import type { TreeNode } from "../../../../lib/types";

export const MAX_ESSENTIALS = 12;

const FULL_MESSAGE = `Essentials is full (${MAX_ESSENTIALS})`;

export function dropMessage(pinCount: number): string {
  return pinCount >= MAX_ESSENTIALS ? FULL_MESSAGE : "Drop to add to Essentials";
}

export function isPinned(pins: TreeNode[], nodeId: number): boolean {
  return pins.some((pin) => pin.id === nodeId);
}

export function pinRefusal(pins: TreeNode[], nodeId: number): string | null {
  if (isPinned(pins, nodeId)) return null;
  return pins.length >= MAX_ESSENTIALS ? FULL_MESSAGE : null;
}

export function canPin(kind: TreeNode["kind"]): boolean {
  return kind !== "folder";
}
