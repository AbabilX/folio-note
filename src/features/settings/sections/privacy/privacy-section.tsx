import { useEffect, useState } from "react";
import { useShortcutLabel } from "../../../../lib/shortcuts/use-shortcut-label";
import { useToastStore } from "../../../../stores/toast-store";
import { PinSetup, lockAllWindows, lockApi, useLockStore } from "../../../app-lock";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { SwitchRow } from "../../rows/switch-row";
import { CheckPin } from "./check-pin";

type Mode = "idle" | "turn-on" | "change-old" | "change-new" | "turn-off";

const LOCK_NOTE = "This is a privacy screen, not encryption: your notes on disk are not scrambled, and agents can still read them.";

export function PrivacySection() {
  const enabled = useLockStore((state) => state.enabled);
  const setEnabled = useLockStore((state) => state.setEnabled);
  const lockKeys = useShortcutLabel("lock-now");
  const [mode, setMode] = useState<Mode>("idle");
  const [oldPin, setOldPin] = useState("");

  useEffect(() => {
    lockApi.status().then((status) => setEnabled(status.enabled)).catch(() => {});
  }, [setEnabled]);

  function done(message: string) {
    setMode("idle");
    setOldPin("");
    useToastStore.getState().show(message);
  }

  async function turnOn(pin: string) {
    await lockApi.setPin(null, pin);
    setEnabled(true);
    done("PIN lock is on");
  }

  async function change(pin: string) {
    const result = await lockApi.setPin(oldPin, pin);
    if (!result.ok) {
      setOldPin("");
      setMode("change-old");
      useToastStore.getState().show("Your current PIN was wrong");
      return;
    }
    done("PIN changed");
  }

  return (
    <Group title="App lock" note={LOCK_NOTE}>
      <SwitchRow
        label="Lock with PIN"
        description="Ask for a 4-digit PIN every time Folio Note or a page window opens."
        checked={enabled}
        onChange={(on) => setMode(on ? "turn-on" : "turn-off")}
      />
      {mode === "turn-on" && <PinSetup onChosen={turnOn} onCancel={() => setMode("idle")} />}
      {mode === "change-new" && <PinSetup onChosen={change} onCancel={() => setMode("idle")} />}
      {mode === "change-old" && (
        <CheckPin
          title="Type your current PIN"
          onTyped={async (pin) => {
            setOldPin(pin);
            setMode("change-new");
          }}
          onCancel={() => setMode("idle")}
        />
      )}
      {mode === "turn-off" && (
        <CheckPin
          title="Type your PIN to turn the lock off"
          onTyped={async (pin) => {
            const result = await lockApi.disable(pin);
            if (!result.ok) return result.locked_until;
            setEnabled(false);
            done("PIN lock is off");
          }}
          onCancel={() => setMode("idle")}
        />
      )}
      {enabled && mode === "idle" && (
        <Row label="PIN" description={lockKeys ? `Lock right away with ${lockKeys}.` : "Lock right away."}>
          <div className="st-button-row">
            <button type="button" className="st-button" onClick={() => setMode("change-old")}>
              Change PIN
            </button>
            <button type="button" className="st-button" onClick={lockAllWindows}>
              Lock now
            </button>
          </div>
        </Row>
      )}
    </Group>
  );
}
