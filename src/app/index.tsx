import { useEffect, useState, type CSSProperties } from "react";
import { useAccountStart } from "../features/account";
import { AgentPanel } from "../features/agent-panel";
import { ChatGptWelcome } from "../features/agent-panel/setup/chatgpt";
import { useLoadDatabaseIds } from "../features/database/store/use-load-database-ids";
import { PageEditor } from "../features/editor";
import { FileMapView } from "../features/file-map";
import { useLiveSync } from "../features/live-sync";
import { TemplatePicker } from "../features/new-item";
import { OpenSharedLayer } from "../features/open-shared";
import { PageMenuLayer } from "../features/page-menu";
import { Onboarding } from "../features/profile";
import { QuickSwitcher } from "../features/quick-switcher";
import { Settings } from "../features/settings";
import { Sidebar } from "../features/sidebar";
import { ThemePickerPopover, useChromeStyle } from "../features/space-theme";
import { SplitView } from "../features/split-view";
import { TasksView } from "../features/tasks";
import { useAutoUpdateCheck } from "../features/updates";
import { AttachmentLightbox, AttachmentViewer } from "../features/viewers";
import { useFileMapStore } from "../stores/file-map-store";
import { useLayoutStore } from "../stores/layout-store";
import { useSpacesStore } from "../stores/spaces-store";
import { useTasksPageStore } from "../stores/tasks-page-store";
import { useToastStore } from "../stores/toast-store";
import { useTreeStore } from "../stores/tree-store";
import { EmptyPage } from "./empty-page";
import { OpeningGlance } from "./opening-glance/opening-glance";
import { useNoSideScroll } from "./panel-motion/use-no-side-scroll";
import { useRightPanel } from "./panel-motion/use-right-panel";
import { rightSlotWidth } from "./panel-motion/slot-width";
import { type PanelSide } from "./resize/panel-limits";
import { ResizeHandle } from "./resize/resize-handle";
import { usePanelWidths } from "./resize/use-panel-widths";
import { usePreviewBridge } from "./preview-window/use-preview-bridge";
import { useFileDropGuard } from "./file-drop-guard/use-file-drop-guard";
import { useLayoutShortcuts } from "./shortcuts/use-layout-shortcuts";
import { useSidebarPeek } from "./sidebar-peek/use-sidebar-peek";
import { useWindowButtons } from "./sidebar-peek/use-window-buttons";
import { Toast } from "./toast";
import { EmptyHeader, PanelToggles, SidebarToggleWhenHidden } from "./topbar";
import "./app.css";
import "../features/space-theme/apply/chrome.css";
import "./sidebar-peek/peek.css";
import "./panel-motion/panel-motion.css";

export function App() {
  const loadSpaces = useSpacesStore((state) => state.load);
  const [firstNoteId, setFirstNoteId] = useState<number | null>(null);
  const selectedId = useTreeStore((state) => state.selectedId);
  const nodes = useTreeStore((state) => state.nodes);
  const leftOpen = useLayoutStore((state) => state.leftOpen);
  const rightOpen = useLayoutStore((state) => state.rightOpen);
  const fileMapOpen = useFileMapStore((state) => state.open);
  const tasksOpen = useTasksPageStore((state) => state.open);
  const selected = nodes.find((node) => node.id === selectedId && node.kind === "page");
  const firstNoteSpace = useSpacesStore((state) => state.spaces.find((space) => space.id === selected?.space_id)?.name);
  const chromeStyle = useChromeStyle();
  const panels = usePanelWidths();
  const sizeStyle = { "--sidebar-width": `${panels.widths.left}px`, "--agent-width": `${panels.widths.right}px` } as CSSProperties;
  const peek = useSidebarPeek(leftOpen);
  const rightPanel = useRightPanel(rightOpen);
  useNoSideScroll();
  useWindowButtons(leftOpen || peek.shown);
  useLayoutShortcuts();
  useLiveSync();
  useFileDropGuard();
  useLoadDatabaseIds();
  useAutoUpdateCheck();
  useAccountStart();
  usePreviewBridge();

  useEffect(() => {
    loadSpaces().catch((error) => useToastStore.getState().show(String(error)));
  }, [loadSpaces]);

  useEffect(() => {
    if (firstNoteId !== null && firstNoteId !== selectedId) setFirstNoteId(null);
  }, [firstNoteId, selectedId]);

  return (
    <div className={`app ${leftOpen ? "" : "app-left-closed"}${panels.resizing ? " app-resizing" : ""}`} style={{ ...chromeStyle, ...sizeStyle }}>
      {!leftOpen && <div className="app-peek-edge" {...peek.edgeProps} />}
      <div className={`app-side app-side-left ${sideClass(leftOpen, peek.shown)}`} {...(leftOpen ? {} : peek.sideProps)}>
        <Sidebar />
        {leftOpen && <PanelHandle side="left" label="Resize sidebar" panels={panels} />}
      </div>
      <main className="app-main">
        <div className="app-center">
          <SplitView
            main={tasksOpen ? <TasksView /> : fileMapOpen ? <FileMapView /> : selected ? <MainPage pageId={selected.id} firstNoteSpace={selected.id === firstNoteId ? firstNoteSpace : undefined} /> : <EmptyMain />}
            leading={<SidebarToggleWhenHidden />}
            trailing={<PanelToggles />}
          />
        </div>
      </main>
      <div
        className={`app-side app-side-right ${rightSideClass(rightOpen, rightPanel.reserved)}`}
        style={{ width: rightSlotWidth(rightPanel.reserved, panels.widths.right) }}
        inert={!rightOpen}
      >
        <div className="app-card" style={{ width: panels.widths.right }}>
          <AgentPanel />
        </div>
        {rightOpen && <PanelHandle side="right" label="Resize agent panel" panels={panels} />}
      </div>
      <AttachmentViewer />
      <AttachmentLightbox />
      <Settings />
      <PageMenuLayer />
      <OpenSharedLayer />
      <QuickSwitcher />
      <TemplatePicker />
      <ThemePickerPopover />
      <Onboarding onFirstNote={setFirstNoteId} />
      <ChatGptWelcome />
      <Toast />
      <OpeningGlance />
    </div>
  );
}

function PanelHandle({ side, label, panels }: { side: PanelSide; label: string; panels: ReturnType<typeof usePanelWidths> }) {
  return (
    <ResizeHandle
      side={side}
      label={label}
      width={panels.widths[side]}
      limits={panels.limitsFor(side)}
      onChange={(width) => panels.change(side, width)}
      onDragStart={() => panels.startDrag(side)}
      onDragEnd={panels.endDrag}
      onReset={() => panels.reset(side)}
    />
  );
}

function sideClass(open: boolean, peeking: boolean) {
  if (open) return "app-side-open";
  return peeking ? "app-side-floating app-side-peeking" : "app-side-floating";
}

function rightSideClass(open: boolean, reserved: boolean) {
  if (open) return "app-side-open app-side-reserved";
  return reserved ? "app-side-reserved" : "";
}

function MainPage({ pageId, firstNoteSpace }: { pageId: number; firstNoteSpace?: string }) {
  return <PageEditor key={pageId} pageId={pageId} firstNoteSpace={firstNoteSpace} leading={<SidebarToggleWhenHidden />} trailing={<PanelToggles />} />;
}

function EmptyMain() {
  return (
    <div className="app-empty">
      <EmptyHeader />
      <EmptyPage />
    </div>
  );
}
