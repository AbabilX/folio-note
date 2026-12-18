import { HugeiconsIcon } from "@hugeicons/react";
import { StoneIcon } from "@hugeicons/core-free-icons";
import { useTreeStore } from "../../stores/tree-store";
import "./empty-page.css";

export function EmptyPage() {
  const create = useTreeStore((state) => state.create);

  return (
    <div className="empty-page">
      <div className="empty-page-mark">
        <HugeiconsIcon icon={StoneIcon} size={30} strokeWidth={1.5} />
      </div>
      <h1>Nothing open</h1>
      <p>Pick a page on the left, or start a new one.</p>
      <div className="empty-page-actions">
        <button className="empty-page-primary" onClick={() => create(null, "page", "Untitled")}>
          New page
        </button>
        <button onClick={() => create(null, "folder", "New folder")}>New folder</button>
      </div>
      <p className="empty-page-hint">Swipe left or right on the sidebar to change space.</p>
    </div>
  );
}
