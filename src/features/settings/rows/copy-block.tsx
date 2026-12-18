import { useState } from "react";

const COPIED_MS = 1500;

export function CopyButton({ text }: { text: string }) {
  const [label, setLabel] = useState("Copy");

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setLabel("Copied");
    } catch {
      setLabel("Could not copy");
    }
    window.setTimeout(() => setLabel("Copy"), COPIED_MS);
  }

  return (
    <button className="st-button" onClick={copy}>
      {label}
    </button>
  );
}

export function CopyBlock({ text }: { text: string }) {
  return (
    <div className="st-copy">
      <pre className="st-copy-text">{text}</pre>
      <CopyButton text={text} />
    </div>
  );
}
