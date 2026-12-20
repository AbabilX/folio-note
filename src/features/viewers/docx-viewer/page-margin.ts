export const MIN_PAGE_MARGIN_PX = 48;

export function marginOrMinimum(cssLength: string): number {
  const pixels = Number.parseFloat(cssLength);
  return Number.isFinite(pixels) && pixels >= MIN_PAGE_MARGIN_PX ? pixels : MIN_PAGE_MARGIN_PX;
}

const SIDES = ["Top", "Right", "Bottom", "Left"] as const;

export function ensurePageMargins(shadow: ShadowRoot, className: string) {
  for (const page of shadow.querySelectorAll<HTMLElement>(`section.${className}`)) {
    const computed = getComputedStyle(page);
    for (const side of SIDES) {
      page.style[`padding${side}`] = `${marginOrMinimum(computed[`padding${side}`])}px`;
    }
  }
}
