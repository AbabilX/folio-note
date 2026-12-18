import { useEffect } from "react";
import { PageEditor } from "../features/editor";
import { Sidebar } from "../features/sidebar";
import { AttachmentViewer } from "../features/viewers";
import { useSpacesStore } from "../stores/spaces-store";
import { useToastStore } from "../stores/toast-store";
import { useTreeStore } from "../stores/tree-store";
import { EmptyPage } from "./empty-page";
import { Toast } from "./toast";
import "./app.css";

export function App() {
  const loadSpaces = useSpacesStore((state) => state.load);
  const selectedId = useTreeStore((state) => state.selectedId);
  const nodes = useTreeStore((state) => state.nodes);
  const selected = nodes.find((node) => node.id === selectedId && node.kind === "page");

  useEffect(() => {
    loadSpaces().catch((error) => useToastStore.getState().show(String(error)));
  }, [loadSpaces]);

  return (
    <div className="app">
      <Sidebar />
      <main className="app-main">
        <div className="app-topbar" data-tauri-drag-region />
        <div className="app-content">
          {selected ? <PageEditor key={selected.id} pageId={selected.id} /> : <EmptyPage />}
        </div>
      </main>
      <AttachmentViewer />
      <Toast />
    </div>
  );
}
