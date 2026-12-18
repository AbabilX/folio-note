export const MOTION_MS = 220;

export function motionTime(reduced: boolean) {
  return reduced ? 0 : MOTION_MS;
}

export function wantsLessMotion() {
  const setting = document.documentElement.classList.contains("reduce-motion");
  const system = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return setting || system;
}
