import { useEffect, useState } from "react";
import { copyText } from "./copy-text";

const DONE_MS = 1600;

export function CopyCode({ code }: { code: string }) {
  const [label, setLabel] = useState("Copy");

  useEffect(() => {
    if (label === "Copy") return;
    const timer = window.setTimeout(() => setLabel("Copy"), DONE_MS);
    return () => window.clearTimeout(timer);
  }, [label]);

  return (
    <button type="button" className="fv-copy" contentEditable={false} aria-live="polite" onClick={async () => setLabel((await copyText(code)) ? "Copied" : "Not copied")}>
      {label}
    </button>
  );
}
