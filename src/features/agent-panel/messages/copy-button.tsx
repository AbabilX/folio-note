import { useState } from "react";
import { Copy01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { IconButton } from "../shared/icon-button";

export function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1400);
  }

  return <IconButton icon={copied ? Tick02Icon : Copy01Icon} title={copied ? "Copied" : "Copy"} onClick={copy} />;
}
