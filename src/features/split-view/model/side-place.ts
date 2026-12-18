import type { SidePlace } from "./drop-plan";

export function sideOnLeftAfter(place: SidePlace, state: { sideOpen: boolean; sideOnLeft: boolean }) {
  if (place !== "keep") return place === "left";
  return state.sideOpen && state.sideOnLeft;
}
