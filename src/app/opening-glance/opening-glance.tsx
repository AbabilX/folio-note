import { useCallback, useEffect, useRef, useState } from "react";
import { PeachMascot } from "../../components/peach-mascot";
import { wantsLessMotion } from "../../lib/motion/motion";
import { playBreezeSound } from "../../lib/sound/breeze-sound";
import { useSettingsStore } from "../../stores/settings-store";
import { useOpeningGlanceStore } from "./opening-glance-store";
import "./opening-glance.css";

const HOLD_MS = 680;
const EXIT_MS = 320;

let initialGlanceDone = false;

export function OpeningGlance() {
  const replayCount = useOpeningGlanceStore((state) => state.replayCount);
  const [visible, setVisible] = useState(false);
  const [closing, setClosing] = useState(false);
  const stopAudioRef = useRef<(() => void) | null>(null);
  const timersRef = useRef<number[]>([]);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) window.clearTimeout(id);
    timersRef.current = [];
  }, []);

  const dismiss = useCallback(() => {
    clearTimers();
    stopAudioRef.current?.();
    stopAudioRef.current = null;
    setClosing(true);
    initialGlanceDone = true;
    const hideId = window.setTimeout(() => {
      setVisible(false);
      setClosing(false);
    }, wantsLessMotion() ? 120 : EXIT_MS);
    timersRef.current.push(hideId);
  }, [clearTimers]);

  const startGlance = useCallback(
    (forceShow: boolean) => {
      const { openingGlance, startupSound } = useSettingsStore.getState();
      if (!forceShow && (!openingGlance || wantsLessMotion())) return;

      clearTimers();
      stopAudioRef.current?.();
      stopAudioRef.current = null;

      setClosing(false);
      setVisible(true);

      if (startupSound || forceShow) {
        stopAudioRef.current = playBreezeSound();
      }

      const exitId = window.setTimeout(() => {
        setClosing(true);
      }, HOLD_MS);

      const doneId = window.setTimeout(() => {
        initialGlanceDone = true;
        setVisible(false);
        setClosing(false);
        stopAudioRef.current = null;
      }, HOLD_MS + EXIT_MS);

      timersRef.current.push(exitId, doneId);
    },
    [clearTimers],
  );

  useEffect(() => {
    if (initialGlanceDone) return;
    startGlance(false);
    return () => {
      clearTimers();
      stopAudioRef.current?.();
      stopAudioRef.current = null;
    };
  }, [startGlance, clearTimers]);

  useEffect(() => {
    if (replayCount === 0) return;
    startGlance(true);
  }, [replayCount, startGlance]);

  useEffect(() => {
    if (!visible) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" || event.key === " ") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visible, dismiss]);

  if (!visible) return null;

  return (
    <div
      className={`og-overlay${closing ? " og-closing" : ""}`}
      role="status"
      aria-label="Opening Folio Note"
      onClick={dismiss}
    >
      <svg className="og-breeze" viewBox="0 0 640 240" aria-hidden="true" focusable="false">
        <path className="og-breeze-path og-breeze-1" d="M 24 148 C 156 146, 240 82, 368 96 C 454 106, 520 72, 608 78" />
        <path className="og-breeze-path og-breeze-2" d="M 76 184 C 216 178, 304 128, 444 136 C 514 140, 566 116, 622 122" />
      </svg>
      <div className="og-stage">
        <div className="og-mark">
          <PeachMascot mood="idle" size={104} />
        </div>
        <div className="og-wordmark">Folio Note</div>
        <div className="og-sub">Local notes · AI at your side</div>
      </div>
    </div>
  );
}
