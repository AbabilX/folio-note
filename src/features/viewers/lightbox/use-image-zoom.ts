import { useEffect, useRef, useState, type RefObject } from "react";
import { FIT_VIEW, clampPan, fitScale, toggleFitOrActual, zoomAround, zoomPercent, type Size, type ZoomView } from "./image-zoom";
import type { ZoomAction } from "./zoom-keys";

const BUTTON_STEP = 1.25;
const NO_SIZE: Size = { width: 0, height: 0 };

export interface ImageZoom {
  view: ZoomView;
  fitted: Size;
  percent: number;
  setNatural: (size: Size) => void;
  zoomBy: (factor: number, point?: { x: number; y: number }) => void;
  panTo: (x: number, y: number) => void;
  toggle: () => void;
  runAction: (action: ZoomAction) => void;
}

function useElementSize(elementRef: RefObject<HTMLElement | null>): Size {
  const [size, setSize] = useState<Size>(NO_SIZE);
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;
    const measure = () => setSize({ width: element.clientWidth, height: element.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [elementRef]);
  return size;
}

export function useImageZoom(stageRef: RefObject<HTMLElement | null>): ImageZoom {
  const stage = useElementSize(stageRef);
  const [natural, setNatural] = useState<Size>(NO_SIZE);
  const [view, setView] = useState<ZoomView>(FIT_VIEW);
  const ratio = fitScale(natural, stage);
  const fitted = { width: natural.width * ratio, height: natural.height * ratio };
  const latest = useRef({ ratio, fitted, stage });
  latest.current = { ratio, fitted, stage };

  function update(change: (current: ZoomView) => ZoomView) {
    setView((current) => clampPan(change(current), latest.current.fitted, latest.current.stage));
  }

  function zoomBy(factor: number, point = { x: 0, y: 0 }) {
    update((current) => zoomAround(current, factor, point, latest.current.ratio));
  }

  function runAction(action: ZoomAction) {
    if (action === "fit") update(() => FIT_VIEW);
    else zoomBy(action === "in" ? BUTTON_STEP : 1 / BUTTON_STEP);
  }

  return {
    view,
    fitted,
    percent: zoomPercent(view, ratio),
    setNatural,
    zoomBy,
    panTo: (x, y) => update((current) => ({ ...current, x, y })),
    toggle: () => update((current) => toggleFitOrActual(current, latest.current.ratio)),
    runAction,
  };
}
