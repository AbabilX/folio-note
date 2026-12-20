import { HugeiconsIcon } from "@hugeicons/react";
import { SquareLock02Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { lockApi } from "../model/lock-api";
import { waitText } from "../model/pin-input";
import { useLockStore } from "../lock-store";
import { PinBoxes } from "../pin-boxes/pin-boxes";
import { ForgotPin } from "./forgot-pin";
import { useCountdown } from "./use-countdown";
import "./lock-screen.css";
import { LiquidFill } from "../../../components/liquid-fill";

export function LockScreen() {
  const unlock = useLockStore((state) => state.unlock);
  const [pin, setPin] = useState("");
  const [shakeCount, setShakeCount] = useState(0);
  const [message, setMessage] = useState("");
  const [lockedUntil, setLockedUntil] = useState(0);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const millisLeft = useCountdown(lockedUntil);
  const waiting = millisLeft > 0;

  useEffect(() => {
    lockApi.status().then((status) => setLockedUntil(status.locked_until)).catch(() => {});
  }, []);

  async function check(typed: string) {
    setBusy(true);
    try {
      const result = await lockApi.verify(typed);
      if (result.ok) return unlock();
      setLockedUntil(result.locked_until);
      setMessage("Wrong PIN");
      setShakeCount((count) => count + 1);
    } catch (error) {
      setMessage(String(error));
    } finally {
      setPin("");
      setBusy(false);
    }
  }

  return (
    <div className="lock-screen" role="dialog" aria-modal="true" aria-label="Folio Note is locked">
      <div className="lock-card">
        <span className="lock-icon">
          <HugeiconsIcon icon={SquareLock02Icon} size={26} strokeWidth={1.6} />
        </span>
        <h1 className="lock-title">Folio Note is locked</h1>
        {forgot ? (
          <ForgotPin onDone={unlock} onBack={() => setForgot(false)} />
        ) : (
          <>
            <p className="lock-hint">Type your PIN to open your notes.</p>
            <PinBoxes label="PIN" value={pin} onChange={setPin} onComplete={(typed) => void check(typed)} disabled={busy || waiting} shakeCount={shakeCount} />
            <p className="lock-message" role="alert">
              {busy && <LiquidFill size="xs" label="Checking PIN" />}
              {busy ? "Checking…" : waiting ? waitText(millisLeft) : message}
            </p>
            <button type="button" className="lock-link" onClick={() => setForgot(true)}>
              Forgot PIN?
            </button>
          </>
        )}
      </div>
    </div>
  );
}
