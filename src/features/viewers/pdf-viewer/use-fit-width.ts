import { useEffect, useState, type RefObject } from "react";
import { fitWidthScale } from "./zoom";

const REFIT_DELAY = 120;

export function useFitWidth(scrollerRef: RefObject<HTMLElement | null>, pageWidth: number | null) {
  const [scale, setScale] = useState<number | null>(null);
  const [fitting, setFitting] = useState(true);

  useEffect(() => {
    const scroller = scrollerRef.current;
    if (!scroller || !pageWidth || !fitting) return;
    let timer = 0;
    const fit = () => {
      if (scroller.clientWidth > 0) setScale(fitWidthScale(pageWidth, scroller.clientWidth));
    };
    fit();
    const observer = new ResizeObserver(() => {
      window.clearTimeout(timer);
      timer = window.setTimeout(fit, REFIT_DELAY);
    });
    observer.observe(scroller);
    return () => {
      observer.disconnect();
      window.clearTimeout(timer);
    };
  }, [scrollerRef, pageWidth, fitting]);

  function zoomTo(next: number) {
    setFitting(false);
    setScale(next);
  }

  function fitWidth() {
    const scroller = scrollerRef.current;
    if (scroller && pageWidth) setScale(fitWidthScale(pageWidth, scroller.clientWidth));
    setFitting(true);
  }

  return { scale, zoomTo, fitWidth };
}
