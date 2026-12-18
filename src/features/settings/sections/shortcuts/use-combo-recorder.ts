import { useEffect, useRef } from "react";
import { IS_MAC } from "../../../../lib/shortcuts/platform";
import { interpretRecording, type RecordingResult } from "../../../../lib/shortcuts/recording";

export function useComboRecorder(active: boolean, onResult: (result: RecordingResult) => void) {
  const onResultRef = useRef(onResult);
  onResultRef.current = onResult;

  useEffect(() => {
    if (!active) return;
    function onKeyDown(event: KeyboardEvent) {
      event.preventDefault();
      event.stopPropagation();
      if (event.repeat) return;
      onResultRef.current(interpretRecording(event, IS_MAC));
    }
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [active]);
}
