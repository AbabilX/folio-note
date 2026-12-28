import { isTauri } from "@tauri-apps/api/core";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useEffect, useState } from "react";
import { FrameIcon, type FrameIconName } from "./frame-icon";
import { needsCustomFrame } from "./platform";
import "./frame.css";

const appWindow = isTauri() ? getCurrentWindow() : null;
const framedWindow = appWindow && needsCustomFrame(navigator.platform, appWindow.label) ? appWindow : null;

/** Our own title bar for the main window on Windows. Renders nothing anywhere else. */
export function WindowsFrame() {
  const [maximized, setMaximized] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!framedWindow) return;
    const update = () => framedWindow.isMaximized().then(setMaximized).catch(() => setFailed(true));
    void update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);

  if (!framedWindow) return null;
  const controls: { id: string; label: string; icon: FrameIconName; run: () => Promise<void> }[] = [
    { id: "minimize", label: "Minimize", icon: "minimize", run: () => framedWindow.minimize() },
    {
      id: "maximize",
      label: maximized ? "Restore" : "Maximize",
      icon: maximized ? "restore" : "maximize",
      run: () => framedWindow.toggleMaximize(),
    },
    { id: "close", label: "Close", icon: "close", run: () => framedWindow.close() },
  ];

  function runControl(run: () => Promise<void>) {
    setFailed(false);
    run().catch(() => setFailed(true));
  }

  return (
    <div className="windows-frame" data-tauri-drag-region>
      <img src="/app-icon.png" alt="" draggable={false} />
      Folio Note
      {failed && <span role="alert">Window control unavailable</span>}
      {controls.map(({ id, label, icon, run }) => (
        <button key={id} type="button" title={label} aria-label={label} onClick={() => runControl(run)}>
          <FrameIcon name={icon} />
        </button>
      ))}
    </div>
  );
}
