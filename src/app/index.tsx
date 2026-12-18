import { useEffect } from "react";
import { AgentPanel } from "../features/agent-panel";
import { PageEditor } from "../features/editor";
import { PageMenuLayer } from "../features/page-menu";
import { QuickSwitcher } from "../features/quick-switcher";
import { Settings } from "../features/settings";
import { Sidebar } from "../features/sidebar";
import { ThemePickerPopover, useChromeStyle } from "../features/space-theme";
import { SplitView } from "../features/split-view";
import { AttachmentViewer } from "../features/viewers";
import { useLayoutStore } from "../stores/layout-store";
import { useSpacesStore } from "../stores/spaces-store";
import { useToastStore } from "../stores/toast-store";
import { useTreeStore } from "../stores/tree-store";
import { EmptyPage } from "./empty-page";
import { useLayoutShortcuts } from "./shortcuts/use-layout-shortcuts";
import { useSidebarPeek } from "./sidebar-peek/use-sidebar-peek";
import { useWindowButtons } from "./sidebar-peek/use-window-buttons";
import { Toast } from "./toast";
import { EmptyHeader, PanelToggles, SidebarToggleWhenHidden } from "./topbar";
import "./app.css";
import "../features/space-theme/apply/chrome.css";
import "./sidebar-peek/peek.css";

export function App() {
  const loadSpaces = useSpacesStore((state) => state.load);
  const selectedId = useTreeStore((state) => state.selectedId);
  const nodes = useTreeStore((state) => state.nodes);
  const leftOpen = useLayoutStore((state) => state.leftOpen);
  const rightOpen = useLayoutStore((state) => state.rightOpen);
  const selected = nodes.find((node) => node.id === selectedId && node.kind === "page");
  const chromeStyle = useChromeStyle();
  const peek = useSidebarPeek(leftOpen);
  useWindowButtons(leftOpen || peek.shown);
  useLayoutShortcuts();

  useEffect(() => {
    loadSpaces().catch((error) => useToastStore.getState().show(String(error)));
  }, [loadSpaces]);

  return (
    <div className={`app ${leftOpen ? "" : "app-left-closed"}`} style={chromeStyle}>
      {!leftOpen && <div className="app-peek-edge" {...peek.edgeProps} />}
      <div className={`app-side app-side-left ${sideClass(leftOpen, peek.shown)}`} {...(leftOpen ? {} : peek.sideProps)}>
        <Sidebar />
      </div>
      <main className="app-main">
        <div className="app-center">
          <SplitView main={selected ? <MainPage pageId={selected.id} /> : <EmptyMain />} />
        </div>
      </main>
      <div className={`app-side app-side-right ${rightOpen ? "app-side-open" : ""}`}>
        <div className="app-card">
          <AgentPanel />
        </div>
      </div>
      <AttachmentViewer />
      <Settings />
      <PageMenuLayer />
      <QuickSwitcher />
      <ThemePickerPopover />
      <Toast />
    </div>
  );
}

function sideClass(open: boolean, peeking: boolean) {
  if (open) return "app-side-open";
  return peeking ? "app-side-floating app-side-peeking" : "app-side-floating";
}

function MainPage({ pageId }: { pageId: number }) {
  return <PageEditor key={pageId} pageId={pageId} leading={<SidebarToggleWhenHidden />} trailing={<PanelToggles />} />;
}

function EmptyMain() {
  return (
    <div className="app-empty">
      <EmptyHeader />
      <EmptyPage />
    </div>
  );
}
