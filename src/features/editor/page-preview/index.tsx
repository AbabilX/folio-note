import { useEffect, useState, type RefObject } from "react";
import { createHoverIntent } from "./hover-intent";
import { PreviewCard, type PreviewTarget } from "./preview-card";
import { watchPageHover } from "./watch-page-hover";
import "./page-preview.css";

function targetOf(link: Element | null): PreviewTarget | null {
  if (!link?.isConnected) return null;
  const { mentionPageId, previewPageId } = (link as HTMLElement).dataset;
  return { pageId: Number(mentionPageId ?? previewPageId), box: link.getBoundingClientRect() };
}

export function PagePreview({ rootRef }: { rootRef: RefObject<HTMLElement | null> }) {
  const [target, setTarget] = useState<PreviewTarget | null>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    return watchPageHover(root, createHoverIntent<Element>({ show: (link) => setTarget(targetOf(link)) }));
  }, [rootRef]);

  return target && <PreviewCard key={target.pageId} {...target} />;
}
