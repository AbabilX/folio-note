import { useRef, useState } from "react";

const SLIDE_MS = 220;

export function useSlide() {
  const [offset, setOffset] = useState(0);
  const [animating, setAnimating] = useState(false);
  const offsetRef = useRef(0);

  function place(value: number, animate: boolean) {
    offsetRef.current = value;
    setAnimating(animate);
    setOffset(value);
  }

  function nextFrame(run: () => void) {
    requestAnimationFrame(() => requestAnimationFrame(run));
  }

  return {
    offset,
    animating,
    current: () => offsetRef.current,
    drag: (value: number) => place(value, false),
    settle: () => place(0, true),
    leaveTo: (direction: 1 | -1, width: number, done: () => void) => {
      place(-direction * width, true);
      window.setTimeout(done, SLIDE_MS);
    },
    enterFrom: (direction: 1 | -1, width: number, done?: () => void) => {
      place(direction * width, false);
      nextFrame(() => {
        place(0, true);
        if (done) window.setTimeout(done, SLIDE_MS);
      });
    },
  };
}
