import { useState } from "react";
import { PinBoxes, useCountdown, waitText } from "../../../app-lock";
import { LiquidFill } from "../../../../components/liquid-fill";

interface CheckPinProps {
  title: string;
  onTyped: (pin: string) => Promise<number | void>;
  onCancel: () => void;
}

export function CheckPin({ title, onTyped, onCancel }: CheckPinProps) {
  const [pin, setPin] = useState("");
  const [shakeCount, setShakeCount] = useState(0);
  const [message, setMessage] = useState("");
  const [lockedUntil, setLockedUntil] = useState(0);
  const [busy, setBusy] = useState(false);
  const millisLeft = useCountdown(lockedUntil);

  async function typed(value: string) {
    setBusy(true);
    try {
      const waitUntil = await onTyped(value);
      if (typeof waitUntil === "number") {
        setLockedUntil(waitUntil);
        setMessage("Wrong PIN");
        setShakeCount((count) => count + 1);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : String(error));
    } finally {
      setPin("");
      setBusy(false);
    }
  }

  return (
    <div className="pin-setup">
      <p className="pin-setup-title">{title}</p>
      <PinBoxes label={title} value={pin} onChange={setPin} onComplete={(value) => void typed(value)} disabled={busy || millisLeft > 0} shakeCount={shakeCount} />
      <p className="pin-setup-message" role="alert">
        {busy && <LiquidFill size="xs" label="Checking PIN" />}
        {busy ? "Checking…" : millisLeft > 0 ? waitText(millisLeft) : message}
      </p>
      <button type="button" className="st-button" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
