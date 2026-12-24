const REST_MS = 350;

export interface HoverIntent<T> {
  enter: (target: T) => void;
  leave: () => void;
  dismiss: () => void;
}

interface HoverDeps<T> {
  show: (target: T | null) => void;
  later?: (run: () => void, delay: number) => unknown;
  cancel?: (id: unknown) => void;
}

export function createHoverIntent<T>(deps: HoverDeps<T>): HoverIntent<T> {
  const { show, later = (run, delay) => setTimeout(run, delay), cancel = (id) => clearTimeout(id as number) } = deps;
  let current: T | null = null;
  let timer: unknown;
  let open = false;

  function dismiss() {
    cancel(timer);
    if (open) show(null);
    open = false;
  }

  return {
    enter(target) {
      if (target === current) return;
      dismiss();
      current = target;
      timer = later(() => {
        open = true;
        show(target);
      }, REST_MS);
    },
    leave() {
      dismiss();
      current = null;
    },
    dismiss,
  };
}
