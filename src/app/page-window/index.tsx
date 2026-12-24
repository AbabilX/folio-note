import { useEffect } from "react";
import { useLoadDatabaseIds } from "../../features/database/store/use-load-database-ids";
import { PageEditor } from "../../features/editor";
import { useLiveSync } from "../../features/live-sync";
import { PageMenuLayer } from "../../features/page-menu";
import { PageWindowSwitcher } from "../../features/quick-switcher";
import { useApplySettings } from "../../features/settings/apply/use-apply-settings";
import { SplitView } from "../../features/split-view";
import { AttachmentViewer } from "../../features/viewers";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { useFileDropGuard } from "../file-drop-guard/use-file-drop-guard";
import { Toast } from "../toast";
import type { PageWindowParams } from "./page-window-params";
import "./page-window.css";
import { LiquidFill } from "../../components/liquid-fill";

export function PageWindow({ pageId, spaceId }: PageWindowParams) {
  const found = useTreeStore((state) => state.nodes.some((node) => node.id === pageId && node.kind === "page"));
  const loaded = useTreeStore((state) => state.spaceId === spaceId);
  useApplySettings();
  useLiveSync();
  useFileDropGuard();
  useLoadDatabaseIds();

  useEffect(() => {
    useTreeStore
      .getState()
      .load(spaceId)
      .then(() => useTreeStore.getState().select(pageId))
      .catch((error) => useToastStore.getState().show(String(error)));
  }, [pageId, spaceId]);

  const body = found ? <PageEditor pageId={pageId} /> : <p className="pw-missing">{loaded ? "This page is gone." : <LiquidFill size="md" label="Opening page" />}</p>;

  return (
    <div className="pw">
      <div className="pw-drag" data-tauri-drag-region />
      <SplitView main={body} />
      <AttachmentViewer />
      <PageMenuLayer />
      <PageWindowSwitcher />
      <Toast />
    </div>
  );
}
