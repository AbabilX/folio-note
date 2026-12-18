import { PageEditor } from "../../editor";
import { ViewerBody } from "../../viewers";
import type { PaneTab } from "../model/pane-tabs";
import { useTabAttachment } from "./use-tab-attachment";

function FileTabBody({ attachmentId }: { attachmentId: string }) {
  const { attachment, error } = useTabAttachment(attachmentId);
  if (error) return <div className="vw-status vw-status-error">This file could not be opened. {error}</div>;
  if (!attachment) return <div className="vw-status">Opening file…</div>;
  return <ViewerBody attachment={attachment} />;
}

export function TabBody({ tab }: { tab: PaneTab }) {
  if (tab.kind === "page") return <PageEditor pageId={tab.nodeId} />;
  return <FileTabBody attachmentId={tab.attachmentId} />;
}
