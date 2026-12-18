import { useEffect } from "react";
import { AgentPanel } from "../features/agent-panel";
import { PageEditor } from "../features/editor";
import { PageMenuLayer } from "../features/page-menu";
import { Settings } from "../features/settings";
import { Sidebar } from "../features/sidebar";
import { SplitView } from "../features/split-view";
import { AttachmentViewer } from "../features/viewers";
import { useLayoutStore } from "../stores/layout-store";
import { useSpacesStore } from "../stores/spaces-store";
import { useToastStore } from "../stores/toast-store";
import { useTreeStore } from "../stores/tree-store";
import { EmptyPage } from "./empty-page";
import { useLayoutShortcuts } from "./shortcuts/use-layout-shortcuts";
import { Toast } from "./toast";
import { Topbar } from "./topbar";
import "./app.css";

export function App() {
  const loadSpaces = useSpacesStore((state) => state.load);
  const selectedId = useTreeStore((state) => state.selectedId);
  const nodes = useTreeStore((state) => state.nodes);
  const leftOpen = useLayoutStore((state) => state.leftOpen);
  const rightOpen = useLayoutStore((state) => state.rightOpen);
  const selected = nodes.find((node) => node.id === selectedId && node.kind === "page");
  useLayoutShortcuts();

  useEffect(() => {
    loadSpaces().catch((error) => useToastStore.getState().show(String(error)));
  }, [loadSpaces]);

  return (
    <div className={`app ${leftOpen ? "" : "app-left-closed"}`}>
      <div className={`app-side app-side-left ${leftOpen ? "app-side-open" : ""}`}>
        <Sidebar />
      </div>
      <main className="app-main">
        <div className="app-center">
          <Topbar />
          <SplitView main={selected ? <PageEditor key={selected.id} pageId={selected.id} /> : <EmptyPage />} />
        </div>
        <div className={`app-side app-side-right ${rightOpen ? "app-side-open" : ""}`}>
          <AgentPanel />
        </div>
      </main>
      <AttachmentViewer />
      <Settings />
      <PageMenuLayer />
      <Toast />
    </div>
  );
}
