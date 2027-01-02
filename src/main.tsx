import "./lib/old-storage-keys";
import { AgentSelection } from "./features/genui/selection";
import { attachWidget } from "./features/agent-panel/attachments/attach-widget";
import React from "react";
import ReactDOM from "react-dom/client";
import { WindowsFrame } from "./app/windows-frame";
import { App } from "./app";
import { PageWindow } from "./app/page-window";
import { pageWindowParams } from "./app/page-window/page-window-params";
import { PdfWindow } from "./app/pdf-window";
import { isPdfWindow } from "./app/pdf-window/pdf-api";
import { PreviewWindow } from "./app/preview-window";
import { isPreviewWindow } from "./app/preview-window/preview-model";
import { AppGate } from "./features/app-lock";
import { CaptureWindow } from "./features/quick-capture/capture-window";
import { isCaptureWindowRequested } from "./features/quick-capture/capture-keys";
import "./styles.css";

const pageWindow = pageWindowParams(window.location.search);

const content = isCaptureWindowRequested(window.location.search) ? (
  <CaptureWindow />
) : isPdfWindow(window.location.search) ? (
  <PdfWindow />
) : (
  <AppGate>{isPreviewWindow(window.location.search) ? <PreviewWindow /> : pageWindow ? <PageWindow {...pageWindow} /> : <AgentSelection.Provider value={attachWidget}><App /></AgentSelection.Provider>}</AppGate>
);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <WindowsFrame />
    {content}
  </React.StrictMode>,
);
