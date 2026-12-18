import { useEffect, useState, type RefObject } from "react";

export function useNearViewport(target: RefObject<HTMLElement | null>, margin = "800px"): boolean {
  const [near, setNear] = useState(false);

  useEffect(() => {
    const element = target.current;
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: margin });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target, margin]);

  return near;
}
