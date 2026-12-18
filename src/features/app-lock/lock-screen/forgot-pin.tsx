import { useState } from "react";
import { lockApi } from "../model/lock-api";
import { useLockStore } from "../lock-store";
import { PinSetup } from "../setup/pin-setup";

type Step = "ask" | "choose" | "new-pin";

export function ForgotPin({ onDone, onBack }: { onDone: () => void; onBack: () => void }) {
  const setEnabled = useLockStore((state) => state.setEnabled);
  const [step, setStep] = useState<Step>("ask");
  const [message, setMessage] = useState("");

  async function askMac() {
    setMessage("");
    try {
      const passed = await lockApi.askDeviceOwner();
      if (passed) setStep("choose");
      else setMessage("Your Mac did not confirm it was you.");
    } catch (error) {
      setMessage(`${String(error)}. To reset the lock, quit Folio Note and delete the app_lock row in folio.db (Settings → Data shows the folder).`);
    }
  }

  async function turnOff() {
    try {
      await lockApi.disable(null);
      setEnabled(false);
      onDone();
    } catch (error) {
      setMessage(String(error));
    }
  }

  async function savePin(pin: string) {
    const result = await lockApi.setPin(null, pin);
    if (!result.ok) throw new Error("Could not save the new PIN");
    onDone();
  }

  if (step === "new-pin") return <PinSetup onChosen={savePin} />;

  if (step === "choose") {
    return (
      <div className="lock-choices">
        <p className="lock-hint">It's you. What should happen to the lock?</p>
        <button type="button" className="lock-button lock-button-main" onClick={() => setStep("new-pin")}>
          Set a new PIN
        </button>
        <button type="button" className="lock-button" onClick={() => void turnOff()}>
          Turn the lock off
        </button>
        <p className="lock-message" role="alert">{message}</p>
      </div>
    );
  }

  return (
    <div className="lock-choices">
      <p className="lock-hint">Confirm with Touch ID or your Mac password to get back in.</p>
      <button type="button" className="lock-button lock-button-main" onClick={() => void askMac()}>
        Use Touch ID or Mac password
      </button>
      <button type="button" className="lock-link" onClick={onBack}>
        Back to PIN
      </button>
      <p className="lock-message" role="alert">{message}</p>
    </div>
  );
}
