import type { Space } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { Icon } from "../icons";

export function SpaceHeader({ space }: { space: Space | null }) {
  const create = useTreeStore((state) => state.create);

  return (
    <div className="sb-space">
      <span className="sb-space-icon">{space?.icon ?? "·"}</span>
      <span className="sb-space-name">{space?.name ?? "Loading…"}</span>
      <button className="sb-icon-button" title="New page" onClick={() => create(null, "page", "Untitled")}>
        <Icon name="plus" />
      </button>
      <button className="sb-icon-button" title="New folder" onClick={() => create(null, "folder", "New folder")}>
        <Icon name="folderPlus" />
      </button>
    </div>
  );
}
