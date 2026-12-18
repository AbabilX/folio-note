import { shiftBetween, slotAfterMove, type Box, type Point } from "./sort-math";

export const GLIDE_MS = 180;
const GLIDE_EASE = "cubic-bezier(0.2, 0.8, 0.2, 1)";

function moveTo(offset: Point, scale: number): string {
  return `translate3d(${offset.x}px, ${offset.y}px, 0) scale(${scale})`;
}

export function measureCells(grid: HTMLElement, tiles: HTMLElement[]) {
  const gridRect = grid.getBoundingClientRect();
  const gridBox: Box = { left: gridRect.left, top: gridRect.top, width: gridRect.width, height: gridRect.height };
  const cells: Box[] = tiles.map((tile) => ({
    left: gridRect.left + tile.offsetLeft,
    top: gridRect.top + tile.offsetTop,
    width: tile.offsetWidth,
    height: tile.offsetHeight,
  }));
  return { gridBox, cells };
}

export function followPointer(tile: HTMLElement, offset: Point) {
  tile.style.transition = "none";
  tile.style.transform = moveTo(offset, 1.04);
}

export function glideTo(tile: HTMLElement, offset: Point, reduced: boolean) {
  tile.style.transition = reduced ? "none" : `transform ${GLIDE_MS}ms ${GLIDE_EASE}`;
  tile.style.transform = moveTo(offset, 1);
}

export function fadeAway(tile: HTMLElement, reduced: boolean) {
  tile.style.transition = reduced ? "none" : `opacity ${GLIDE_MS}ms ease-out`;
  tile.style.opacity = "0";
}

export function makeRoom(tiles: HTMLElement[], cells: Box[], from: number, to: number) {
  tiles.forEach((tile, index) => {
    if (index === from) return;
    const slot = slotAfterMove(index, from, to);
    const shift = shiftBetween(cells[index], cells[slot]);
    tile.style.transform = slot === index ? "" : moveTo(shift, 1);
  });
}

export function clearTiles(tiles: HTMLElement[]) {
  tiles.forEach((tile) => {
    tile.style.transition = "";
    tile.style.transform = "";
    tile.style.opacity = "";
    tile.classList.remove("es-tile-lifted", "es-tile-leaving");
  });
}
