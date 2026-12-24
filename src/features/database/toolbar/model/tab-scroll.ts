interface TabBox {
  left: number;
  width: number;
}

interface TabStrip {
  scrollLeft: number;
  width: number;
}

export function scrollLeftToShow(tab: TabBox, strip: TabStrip): number {
  const furthest = tab.left;
  const nearest = tab.left + tab.width - strip.width;
  return Math.min(furthest, Math.max(nearest, strip.scrollLeft));
}
