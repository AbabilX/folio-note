export interface SwipeState {
  total: number;
  used: boolean;
  lastTime: number;
}

export interface WheelInput {
  deltaX: number;
  deltaY: number;
  time: number;
}

const SWITCH_DISTANCE = 80;
const GESTURE_GAP_MS = 180;

export function emptySwipe(): SwipeState {
  return { total: 0, used: false, lastTime: -Infinity };
}

export function readSwipe(state: SwipeState, input: WheelInput): { state: SwipeState; step: 1 | -1 | 0 } {
  const gestureEnded = input.time - state.lastTime > GESTURE_GAP_MS;
  const current = gestureEnded ? { ...emptySwipe(), lastTime: input.time } : { ...state, lastTime: input.time };

  const mostlyVertical = Math.abs(input.deltaY) > Math.abs(input.deltaX);
  if (mostlyVertical || current.used) return { state: current, step: 0 };

  const total = current.total + input.deltaX;
  if (Math.abs(total) < SWITCH_DISTANCE) return { state: { ...current, total }, step: 0 };

  return { state: { ...current, total: 0, used: true }, step: total > 0 ? 1 : -1 };
}
