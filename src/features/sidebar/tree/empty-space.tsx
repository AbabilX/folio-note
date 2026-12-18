import { useTreeStore } from "../../../stores/tree-store";

export function EmptySpace() {
  const create = useTreeStore((state) => state.create);

  return (
    <div className="sb-empty">
      <p className="sb-empty-title">This space is empty</p>
      <p className="sb-empty-text">Start with a page, make a folder, or drop files here.</p>
      <div className="sb-empty-actions">
        <button onClick={() => create(null, "page", "Untitled")}>New page</button>
        <button onClick={() => create(null, "folder", "New folder")}>New folder</button>
      </div>
    </div>
  );
}
