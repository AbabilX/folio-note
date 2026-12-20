import type { Attachment } from "../../../lib/types";
import { PageEditor } from "../../editor";
import { ViewerBody } from "../../viewers";
import { ViewerStatus } from "../../viewers/file-info/viewer-status";
import { FileHeader } from "../header/file-header";
import { tabKey, type PaneTab } from "../model/pane-tabs";
import { useTabAttachment } from "./use-tab-attachment";

function FileContent({ attachment, error }: { attachment: Attachment | null; error: string | null }) {
  if (error) return <div className="vw-status vw-status-error">This file could not be opened. {error}</div>;
  if (!attachment) return <ViewerStatus text="Opening file…" loading />;
  return <ViewerBody attachment={attachment} />;
}

function FileTabBody({ attachmentId, keyOfTab }: { attachmentId: string; keyOfTab: string }) {
  const { attachment, error } = useTabAttachment(attachmentId);

  return (
    <>
      <FileHeader tabKey={keyOfTab} attachment={attachment} />
      <FileContent attachment={attachment} error={error} />
    </>
  );
}

export function TabBody({ tab }: { tab: PaneTab }) {
  if (tab.kind === "page") return <PageEditor pageId={tab.nodeId} />;
  return <FileTabBody attachmentId={tab.attachmentId} keyOfTab={tabKey(tab)} />;
}
