import { clampScale, type Camera } from "./viewport";

const CAMERA_EASE = 0.22;
const POS_EPSILON = 0.25;
const SCALE_EPSILON = 0.001;
const DEFAULT_FOCUS_MIN_SCALE = 1.15;

export interface CameraStepResult {
  camera: Camera;
  done: boolean;
}

export function stepCamera(current: Camera, target: Camera, instant: boolean): CameraStepResult {
  if (instant) return { camera: { ...target }, done: true };
  const dx = target.x - current.x;
  const dy = target.y - current.y;
  const ds = target.scale - current.scale;
  if (Math.abs(dx) < POS_EPSILON && Math.abs(dy) < POS_EPSILON && Math.abs(ds) < SCALE_EPSILON) {
    return { camera: { ...target }, done: true };
  }
  return {
    camera: {
      x: current.x + dx * CAMERA_EASE,
      y: current.y + dy * CAMERA_EASE,
      scale: current.scale + ds * CAMERA_EASE,
    },
    done: false,
  };
}

export function cameraForNode(x: number, y: number, currentScale: number, minScale = DEFAULT_FOCUS_MIN_SCALE): Camera {
  return {
    x,
    y,
    scale: clampScale(Math.max(currentScale, minScale)),
  };
}
