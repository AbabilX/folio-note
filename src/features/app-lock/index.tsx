import { useEffect, type ReactNode } from "react";
import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { useApplySettings } from "../settings/apply/use-apply-settings";
import { installKeyGuard } from "./key-guard";
import { lockAllWindows, useLockWhenAnyWindowLocks } from "./lock-everywhere";
import { LockScreen } from "./lock-screen/lock-screen";
import { useLockStore } from "./lock-store";
import "./lock-screen/lock-screen.css";

installKeyGuard();

export function AppGate({ children }: { children: ReactNode }) {
  const gate = useLockStore((state) => state.gate);
  const appMounted = useLockStore((state) => state.appMounted);
  const problem = useLockStore((state) => state.problem);
  useApplySettings();
  useShortcut("lock-now", lockAllWindows);
  useLockWhenAnyWindowLocks();

  useEffect(() => {
    void useLockStore.getState().check();
  }, []);

  if (gate === "failed") {
    return (
      <div className="lock-screen">
        <p className="lock-message">Folio Note could not start: {problem}</p>
      </div>
    );
  }

  const open = gate === "open";
  return (
    <>
      {appMounted && (
        <div style={{ display: open ? "contents" : "none" }} inert={!open}>
          {children}
        </div>
      )}
      {gate === "locked" && <LockScreen />}
      {gate === "checking" && <div className="lock-screen" aria-hidden="true" />}
    </>
  );
}

export { useLockStore } from "./lock-store";
export { PinBoxes } from "./pin-boxes/pin-boxes";
export { PinSetup } from "./setup/pin-setup";
export { lockApi } from "./model/lock-api";
export { lockAllWindows } from "./lock-everywhere";
export { useCountdown } from "./lock-screen/use-countdown";
export { waitText } from "./model/pin-input";
