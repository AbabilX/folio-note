import { isTauri } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import { captureApi, type QuickCaptureState } from "../capture-api";

export function useQuickCapture() {
  const [state, setState] = useState<QuickCaptureState | null>(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    if (!isTauri()) return;
    captureApi.state().then(setState).catch(() => setState(null));
  }, []);

  async function change(enabled: boolean, shortcut: string) {
    try {
      setState(await captureApi.change(enabled, shortcut));
      setProblem("");
    } catch (error) {
      setProblem(String(error));
    }
  }

  async function setTarget(spaceId: number | null, pageName: string) {
    try {
      setState(await captureApi.setTarget(spaceId, pageName));
      setProblem("");
    } catch (error) {
      setProblem(String(error));
    }
  }

  return {
    state,
    problem,
    setEnabled: (enabled: boolean) => state && change(enabled, state.shortcut),
    setShortcut: (shortcut: string) => state && change(state.enabled, shortcut),
    setTarget,
    report: setProblem,
  };
}
