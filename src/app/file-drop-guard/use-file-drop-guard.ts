import { useEffect } from "react";
import { stopStrayFileDrop } from "./stray-file-drop";

export function useFileDropGuard() {
  useEffect(() => {
    window.addEventListener("dragover", stopStrayFileDrop);
    window.addEventListener("drop", stopStrayFileDrop);
    return () => {
      window.removeEventListener("dragover", stopStrayFileDrop);
      window.removeEventListener("drop", stopStrayFileDrop);
    };
  }, []);
}
