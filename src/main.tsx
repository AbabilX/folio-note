import "./lib/old-storage-keys";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app";
import { PageWindow } from "./app/page-window";
import { pageWindowParams } from "./app/page-window/page-window-params";
import { AppGate } from "./features/app-lock";
import { CaptureWindow } from "./features/quick-capture/capture-window";
import { isCaptureWindowRequested } from "./features/quick-capture/capture-keys";
import "./styles.css";

const pageWindow = pageWindowParams(window.location.search);

const content = isCaptureWindowRequested(window.location.search) ? (
  <CaptureWindow />
) : (
  <AppGate>{pageWindow ? <PageWindow {...pageWindow} /> : <App />}</AppGate>
);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(<React.StrictMode>{content}</React.StrictMode>);
