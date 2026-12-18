import "./lib/old-storage-keys";
import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./app";
import { PageWindow } from "./app/page-window";
import { pageWindowParams } from "./app/page-window/page-window-params";
import "./styles.css";

const pageWindow = pageWindowParams(window.location.search);

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>{pageWindow ? <PageWindow {...pageWindow} /> : <App />}</React.StrictMode>,
);
