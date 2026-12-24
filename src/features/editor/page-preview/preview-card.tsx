import { Note01Icon } from "@hugeicons/core-free-icons";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { LiquidFill } from "../../../components/liquid-fill";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useTreeStore } from "../../../stores/tree-store";
import { NodeIcon, iconFromValue } from "../../node-icon";
import { findPageNode, pageLocation } from "./page-location";
import { PreviewBody } from "./preview-body";
import { readPreview, type PreviewData } from "./read-preview";

const GAP = 6;

export interface PreviewTarget {
  pageId: number;
  box: DOMRect;
}

function usePreview(pageId: number) {
  const [data, setData] = useState<PreviewData | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    readPreview(pageId)
      .then((found) => !cancelled && setData(found))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [pageId]);

  return { data, failed };
}

export function PreviewCard({ pageId, box }: PreviewTarget) {
  const { data, failed } = usePreview(pageId);
  const found = useTreeStore((state) => findPageNode(state.nodes, state.nodesBySpace, pageId)?.node);
  const location = useTreeStore((state) => {
    const page = findPageNode(state.nodes, state.nodesBySpace, pageId);
    return page ? pageLocation(page.siblings, useSpacesStore.getState().spaces, page.node) : "";
  });
  const anchor = { x: box.left, y: box.top - GAP, height: box.height + GAP * 2 };
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor);

  return createPortal(
    <div ref={popupRef} className="pv-card" role="tooltip" style={hiddenStyle}>
      <div className="pv-head">
        <span className="pv-icon">
          <NodeIcon icon={iconFromValue(found?.icon ?? "", Note01Icon)} size={18} strokeWidth={1.6} emojiClassName="" />
        </span>
        <span className="pv-title">{found?.title || data?.title || "Untitled"}</span>
      </div>
      {location && <div className="pv-location">{location}</div>}
      {data && <PreviewBody data={data} />}
      {!data && failed && <p className="pv-text pv-empty">The preview could not be loaded.</p>}
      {!data && !failed && <LiquidFill size="sm" label="Opening preview" />}
    </div>,
    document.body,
  );
}
