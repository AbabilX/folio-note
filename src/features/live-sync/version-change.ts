const FOCUSED_DELAY = 1000;
const BACKGROUND_DELAY = 5000;

export function didVersionChange(previous: number | null, next: number): boolean {
  return previous !== null && previous !== next;
}

export function pollDelay(windowFocused: boolean): number {
  return windowFocused ? FOCUSED_DELAY : BACKGROUND_DELAY;
}
