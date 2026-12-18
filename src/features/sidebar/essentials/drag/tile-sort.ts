import type { PointerEvent as ReactPointerEvent } from "react";
import { flushSync } from "react-dom";
import { wantsLessMotion } from "../../../../lib/motion/motion";
import { useEssentialsStore } from "../essentials-store";
import { isOutsideGrid, movedPastThreshold, shiftBetween, targetIndexFor, type Box, type Point } from "./sort-math";
import { GLIDE_MS, clearTiles, fadeAway, followPointer, glideTo, makeRoom, measureCells } from "./tile-styles";

const START_DISTANCE = 4;
const REMOVE_MARGIN = 24;

interface SortSession {
  pointerId: number;
  tile: HTMLElement;
  grid: HTMLElement;
  nodeId: number;
  from: number;
  start: Point;
  lifted: boolean;
  tiles: HTMLElement[];
  cells: Box[];
  gridBox: Box;
  target: number;
  outside: boolean;
  reduced: boolean;
  observer: ResizeObserver | null;
}

let session: SortSession | null = null;
let skipNextClick = false;

export function takeSkippedClick(): boolean {
  const skip = skipNextClick;
  skipNextClick = false;
  return skip;
}

export function pressTile(event: ReactPointerEvent<HTMLElement>, nodeId: number, index: number) {
  const tile = event.currentTarget;
  const grid = tile.closest<HTMLElement>(".es-grid");
  const pressedOnTile = tile.contains(event.target as Node);
  if (session || !grid || !pressedOnTile || event.button !== 0 || event.ctrlKey) return;
  const tiles = Array.from(grid.querySelectorAll<HTMLElement>(":scope > .es-tile"));
  session = {
    pointerId: event.pointerId, tile, grid, nodeId, from: index, start: { x: event.clientX, y: event.clientY },
    lifted: false, tiles, cells: [], gridBox: { left: 0, top: 0, width: 0, height: 0 },
    target: index, outside: false, reduced: false, observer: null,
  };
  tile.setPointerCapture(event.pointerId);
  tile.addEventListener("pointermove", onMove);
  tile.addEventListener("pointerup", onUp);
  tile.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey, true);
}

function remeasure(active: SortSession) {
  const measured = measureCells(active.grid, active.tiles);
  active.cells = measured.cells;
  active.gridBox = measured.gridBox;
  makeRoom(active.tiles, active.cells, active.from, active.target);
}

function lift(active: SortSession) {
  active.lifted = true;
  active.reduced = wantsLessMotion();
  remeasure(active);
  active.grid.classList.add("es-grid-sorting");
  if (!active.reduced) active.grid.classList.add("es-grid-animated");
  active.tile.classList.add("es-tile-lifted");
  document.documentElement.classList.add("es-grabbing");
  active.observer = new ResizeObserver(() => remeasure(active));
  active.observer.observe(active.grid);
}

function follow(active: SortSession, point: Point) {
  followPointer(active.tile, { x: point.x - active.start.x, y: point.y - active.start.y });
  active.outside = isOutsideGrid(point, active.gridBox, REMOVE_MARGIN);
  active.tile.classList.toggle("es-tile-leaving", active.outside);
  const target = active.outside ? active.from : targetIndexFor(point, active.cells);
  if (target === active.target) return;
  active.target = target;
  makeRoom(active.tiles, active.cells, active.from, target);
}

function onMove(event: PointerEvent) {
  if (!session || event.pointerId !== session.pointerId) return;
  const point = { x: event.clientX, y: event.clientY };
  if (!session.lifted && !movedPastThreshold(session.start, point, START_DISTANCE)) return;
  if (!session.lifted) lift(session);
  follow(session, point);
}

function onUp(event: PointerEvent) {
  if (!session || event.pointerId !== session.pointerId) return;
  const active = session;
  stopListening(active);
  if (!active.lifted) return endSession(active);
  skipNextClick = true;
  window.setTimeout(() => (skipNextClick = false), 0);
  if (active.outside) return removeTile(active);
  dropTile(active);
}

function onCancel(event: PointerEvent) {
  if (session && event.pointerId === session.pointerId) springBack(session);
}

function onKey(event: KeyboardEvent) {
  if (!session?.lifted || event.key !== "Escape") return;
  event.preventDefault();
  event.stopPropagation();
  springBack(session);
}

function springBack(active: SortSession) {
  stopListening(active);
  if (!active.lifted) return endSession(active);
  active.tile.classList.remove("es-tile-leaving");
  glideTo(active.tile, { x: 0, y: 0 }, active.reduced);
  makeRoom(active.tiles, active.cells, active.from, active.from);
  afterGlide(active, () => {});
}

function dropTile(active: SortSession) {
  const offset = shiftBetween(active.cells[active.from], active.cells[active.target]);
  glideTo(active.tile, offset, active.reduced);
  afterGlide(active, () => void useEssentialsStore.getState().move(active.nodeId, active.target));
}

function removeTile(active: SortSession) {
  fadeAway(active.tile, active.reduced);
  afterGlide(active, () => void useEssentialsStore.getState().unpin(active.nodeId));
}

function afterGlide(active: SortSession, commit: () => void) {
  window.setTimeout(() => {
    flushSync(commit);
    endSession(active);
  }, active.reduced ? 0 : GLIDE_MS);
}

function stopListening(active: SortSession) {
  active.tile.removeEventListener("pointermove", onMove);
  active.tile.removeEventListener("pointerup", onUp);
  active.tile.removeEventListener("pointercancel", onCancel);
  window.removeEventListener("keydown", onKey, true);
  if (active.tile.hasPointerCapture(active.pointerId)) active.tile.releasePointerCapture(active.pointerId);
  active.observer?.disconnect();
}

function endSession(active: SortSession) {
  clearTiles(active.tiles);
  active.grid.classList.remove("es-grid-sorting", "es-grid-animated");
  document.documentElement.classList.remove("es-grabbing");
  session = null;
}
