import { useEffect, useRef, type RefObject } from "react";

export function useSaveOnRemove(fieldRef: RefObject<HTMLElement | null>, save: () => void) {
  const saveRef = useRef(save);
  saveRef.current = save;

  useEffect(() => {
    const field = fieldRef.current;
    return () => {
      if (field && !field.isConnected) saveRef.current();
    };
  }, [fieldRef]);
}
