import { useState } from "react";
import { PinBoxes } from "../pin-boxes/pin-boxes";
import "./pin-setup.css";
import { LiquidFill } from "../../../components/liquid-fill";

interface PinSetupProps {
  onChosen: (pin: string) => Promise<void>;
  onCancel?: () => void;
}

export function PinSetup({ onChosen, onCancel }: PinSetupProps) {
  const [firstPin, setFirstPin] = useState("");
  const [typing, setTyping] = useState("");
  const [shakeCount, setShakeCount] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const confirming = firstPin !== "";

  async function finished(pin: string) {
    if (!confirming) {
      setFirstPin(pin);
      setTyping("");
      setMessage("");
      return;
    }
    if (pin !== firstPin) {
      setFirstPin("");
      setTyping("");
      setMessage("The PINs did not match. Start again.");
      setShakeCount((count) => count + 1);
      return;
    }
    setBusy(true);
    try {
      await onChosen(pin);
    } catch (error) {
      setMessage(String(error));
      setFirstPin("");
      setTyping("");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pin-setup">
      <p className="pin-setup-title">{confirming ? "Type the same PIN again" : "Choose a 4-digit PIN"}</p>
      <PinBoxes
        key={confirming ? "confirm" : "first"}
        label={confirming ? "Confirm PIN" : "New PIN"}
        value={typing}
        onChange={setTyping}
        onComplete={(pin) => void finished(pin)}
        disabled={busy}
        shakeCount={shakeCount}
      />
      <p className="pin-setup-message" role="alert">
        {busy && <LiquidFill size="xs" label="Saving PIN" />}
        {busy ? "Saving…" : message}
      </p>
      {onCancel && (
        <button type="button" className="st-button" onClick={onCancel}>
          Cancel
        </button>
      )}
    </div>
  );
}
