export type Axis = "none" | "x" | "y";

export interface SwipeTracker {
  axis: Axis;
  offset: number;
  lockedDirection: 1 | -1 | 0;
  lockedAt: number;
  peakDelta: number;
  lastDelta: number;
  decaying: boolean;
}

export interface SwipeWheelInput {
  deltaX: number;
  deltaY: number;
  now: number;
  width: number;
  canGoBack: boolean;
  canGoNext: boolean;
  thresholdScale?: number;
}

export interface SwipeStepResult {
  state: SwipeTracker;
  action: "ignore" | "drag" | "commit";
  direction: 1 | -1 | 0;
  preventDefault: boolean;
}

export interface SwipeEndResult {
  state: SwipeTracker;
  action: "none" | "settle" | "reset";
}

const AXIS_PICK_DISTANCE = 4;
const EDGE_RESISTANCE = 0.3;
const MAX_THRESHOLD = 70;
const REVERSE_COOLDOWN_MS = 140;
const REPEAT_COOLDOWN_MS = 240;
const NEW_SWIPE_SPIKE = 10;
const NEW_SWIPE_MIN_DELTA = 14;

export function createSwipeState(): SwipeTracker {
  return {
    axis: "none",
    offset: 0,
    lockedDirection: 0,
    lockedAt: 0,
    peakDelta: 0,
    lastDelta: 0,
    decaying: false,
  };
}

export function canSwipeSpaces(spaceCount: number): boolean {
  return spaceCount > 1;
}

export function pickAxis(axis: Axis, deltaX: number, deltaY: number): Axis {
  if (axis !== "none") return axis;
  if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < AXIS_PICK_DISTANCE) return "none";
  return Math.abs(deltaX) > Math.abs(deltaY) ? "x" : "y";
}

export function followFinger(
  offset: number,
  deltaX: number,
  canGoBack: boolean,
  canGoNext: boolean,
  width: number,
): number {
  let next = offset - deltaX;
  const blocked = (next < 0 && !canGoNext) || (next > 0 && !canGoBack);
  if (blocked) next = offset - deltaX * EDGE_RESISTANCE;
  return Math.max(-width, Math.min(width, next));
}

export function releaseStep(
  offset: number,
  width: number,
  canGoBack: boolean,
  canGoNext: boolean,
  thresholdScale = 1,
): 1 | -1 | 0 {
  const threshold = Math.min(MAX_THRESHOLD, width / 4) * thresholdScale;
  if (offset <= -threshold && canGoNext) return 1;
  if (offset >= threshold && canGoBack) return -1;
  return 0;
}

function shouldUnlockLocked(state: SwipeTracker, deltaX: number, now: number): boolean {
  const absX = Math.abs(deltaX);
  const elapsed = now - state.lockedAt;
  const eventDirection: 1 | -1 | 0 = deltaX > 0 ? 1 : deltaX < 0 ? -1 : 0;
  if (eventDirection === 0) return false;
  if (eventDirection !== state.lockedDirection) {
    return absX >= AXIS_PICK_DISTANCE && elapsed >= REVERSE_COOLDOWN_MS;
  }
  return (
    state.decaying &&
    elapsed >= REPEAT_COOLDOWN_MS &&
    absX >= state.lastDelta + NEW_SWIPE_SPIKE &&
    absX >= NEW_SWIPE_MIN_DELTA
  );
}

export function stepSwipeWheel(state: SwipeTracker, input: SwipeWheelInput): SwipeStepResult {
  const { deltaX, deltaY, now, width, canGoBack, canGoNext, thresholdScale = 1 } = input;
  if (state.lockedDirection !== 0) {
    const absX = Math.abs(deltaX);
    if (absX < 1 && Math.abs(deltaY) >= AXIS_PICK_DISTANCE) {
      return {
        state: { ...createSwipeState(), axis: "y" },
        action: "ignore",
        direction: 0,
        preventDefault: false,
      };
    }
    if (shouldUnlockLocked(state, deltaX, now)) {
      return stepSwipeWheel(createSwipeState(), input);
    }
    return {
      state: {
        ...state,
        peakDelta: Math.max(state.peakDelta, absX),
        decaying: state.decaying || absX < state.lastDelta,
        lastDelta: absX,
      },
      action: "ignore",
      direction: 0,
      preventDefault: true,
    };
  }

  const axis = pickAxis(state.axis, deltaX, deltaY);
  if (axis !== "x") {
    return { state: { ...state, axis }, action: "ignore", direction: 0, preventDefault: false };
  }

  const offset = followFinger(state.offset, deltaX, canGoBack, canGoNext, width);
  const direction = releaseStep(offset, width, canGoBack, canGoNext, thresholdScale);
  if (direction !== 0) {
    const absX = Math.abs(deltaX);
    return {
      state: {
        axis: "x",
        offset: 0,
        lockedDirection: direction,
        lockedAt: now,
        peakDelta: absX,
        lastDelta: absX,
        decaying: false,
      },
      action: "commit",
      direction,
      preventDefault: true,
    };
  }

  return {
    state: { ...state, axis: "x", offset },
    action: "drag",
    direction: 0,
    preventDefault: true,
  };
}

export function endSwipeGesture(state: SwipeTracker): SwipeEndResult {
  if (state.lockedDirection !== 0) return { state: createSwipeState(), action: "reset" };
  if (state.axis === "x" && state.offset !== 0) return { state: createSwipeState(), action: "settle" };
  return { state: createSwipeState(), action: "none" };
}
