import type { IconSvgElement } from "@hugeicons/react";
import { GALLERY_ICONS, type GalleryIcon } from "./icon-gallery";
import { colorCss, isIconColor, type IconColorName } from "./icon-colors";

export type NodeIconShape = { emoji: string } | { icon: IconSvgElement; color?: string };

const GALLERY_PATTERN = /^hi:([A-Za-z0-9]{1,40}):([a-z]{1,10})$/;

export function findGalleryIcon(name: string): GalleryIcon | undefined {
  return GALLERY_ICONS.find((entry) => entry.name === name);
}

export function parseGalleryIcon(value: string): { name: string; color: IconColorName } | null {
  const match = GALLERY_PATTERN.exec(value);
  if (!match) return null;
  const [, name, color] = match;
  if (!findGalleryIcon(name) || !isIconColor(color)) return null;
  return { name, color };
}

export function isGalleryValue(value: string): boolean {
  return value.startsWith("hi:");
}

export function galleryIconValue(name: string, color: IconColorName): string {
  return `hi:${name}:${color}`;
}

export function iconFromValue(value: string, fallback: IconSvgElement): NodeIconShape {
  if (!value) return { icon: fallback };
  if (!isGalleryValue(value)) return { emoji: value };
  const parsed = parseGalleryIcon(value);
  const entry = parsed && findGalleryIcon(parsed.name);
  if (!parsed || !entry) return { icon: fallback };
  return { icon: entry.icon, color: colorCss(parsed.color) };
}
