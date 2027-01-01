import { useEffect } from "react";
import { drawPageOnce } from "./draw-page";
import "./pdf-window.css";

/** Hidden window: the page is added to the body for paper, nothing is shown. */
export function PdfWindow() {
  useEffect(() => {
    void drawPageOnce();
  }, []);
  return <div className="pdf-window" />;
}
