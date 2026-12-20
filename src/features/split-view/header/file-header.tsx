import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Maximize01Icon } from "@hugeicons/core-free-icons";
import { createPortal } from "react-dom";
import type { Attachment } from "../../../lib/types";
import { usePanesStore } from "../../../stores/panes-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { KindIcon } from "../../viewers";
import { formatSize } from "../../viewers/file-info/file-info";
import { useHeaderPlacement } from "./use-header-placement";
import { LiquidFill } from "../../../components/liquid-fill";

interface FileHeaderProps {
  tabKey: string;
  attachment: Attachment | null;
}

export function FileHeader({ tabKey, attachment }: FileHeaderProps) {
  const placement = useHeaderPlacement();
  if (placement.kind !== "shared") return null;

  return createPortal(
    <>
      <div className="sv-file-title">
        {attachment && <KindIcon kind={attachment.kind} size={16} />}
        {!attachment && <LiquidFill size="xs" label="Opening file" />}
        <span className="sv-file-name">{attachment?.name ?? "Opening file…"}</span>
        {attachment && <span className="sv-file-size">{formatSize(attachment.size)}</span>}
      </div>
      <div className="ph-actions">
        {attachment && (
          <button className="page-action page-action-icon" title="Open full window" onClick={() => useViewerStore.getState().expand(attachment)}>
            <HugeiconsIcon icon={Maximize01Icon} size={15} strokeWidth={1.7} />
          </button>
        )}
        <button className="page-action page-action-icon" title="Close tab" onClick={() => usePanesStore.getState().closeTab(tabKey)}>
          <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={1.8} />
        </button>
      </div>
    </>,
    placement.slot,
  );
}
