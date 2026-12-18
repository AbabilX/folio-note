import { useState } from "react";
import type { Space } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useTreeStore } from "../../../stores/tree-store";
import { Icon } from "../icons";
import type { MenuPoint } from "../row-menu/popup-menu";
import { SpaceMenu } from "../space-switcher/space-menu";

export function SpaceHeader({ space }: { space: Space | null }) {
  const create = useTreeStore((state) => state.create);
  const spaceCount = useSpacesStore((state) => state.spaces.length);
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);

  return (
    <div
      className="sb-space"
      onContextMenu={(event) => {
        event.preventDefault();
        if (space) setMenuAt({ x: event.clientX, y: event.clientY });
      }}
    >
      <span className="sb-space-icon">{space?.icon ?? "·"}</span>
      <span className="sb-space-name">{space?.name ?? "Loading…"}</span>
      <span className="sb-space-actions">
        <button className="sb-icon-button" title="New page" onClick={() => create(null, "page", "Untitled")}>
          <Icon name="plus" size={16} />
        </button>
        <button className="sb-icon-button" title="New folder" onClick={() => create(null, "folder", "New folder")}>
          <Icon name="folderPlus" size={16} />
        </button>
      </span>
      {menuAt && space && (
        <SpaceMenu space={space} at={menuAt} canDelete={spaceCount > 1} onClose={() => setMenuAt(null)} />
      )}
    </div>
  );
}
