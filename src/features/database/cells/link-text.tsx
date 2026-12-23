import { LinkSquare02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { MouseEvent } from "react";
import { openExternalLink } from "../../editor/link-card/open-external-link";

export function LinkText({ url }: { url: string }) {
  function open(event: MouseEvent) {
    event.stopPropagation();
    openExternalLink(url);
  }

  return (
    <>
      <span className="db-text db-link" title={url}>
        {url.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "")}
      </span>
      <button type="button" className="db-icon-button db-link-open" tabIndex={-1} aria-label="Open link" title="Open link" onClick={open}>
        <HugeiconsIcon icon={LinkSquare02Icon} size={14} strokeWidth={1.7} />
      </button>
    </>
  );
}
