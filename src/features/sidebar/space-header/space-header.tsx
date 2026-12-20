import { useState } from "react";
import type { Space } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useTreeStore } from "../../../stores/tree-store";
import { Icon } from "../icons";
import type { MenuPoint } from "../row-menu/popup-menu";
import { useSearchStore } from "../search/search-store";
import { SpaceMenu } from "../space-switcher/space-menu";
import { LiquidFill } from "../../../components/liquid-fill";

export function SpaceHeader({ space }: { space: Space | null }) {
  const create = useTreeStore((state) => state.create);
  const spaceCount = useSpacesStore((state) => state.spaces.length);
  const searchOpen = useSearchStore((state) => state.open);
  const toggleSearch = useSearchStore((state) => state.toggleSearch);
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);

  return (
    <div
      className="sb-section-head sb-space"
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
        if (space) setMenuAt({ x: event.clientX, y: event.clientY });
      }}
    >
      <span className="sb-space-title" title={space?.name ?? "Loading…"}>
        {space?.icon && <span className="sb-space-icon" aria-hidden="true">{space.icon}</span>}
        {!space && <LiquidFill size="xs" label="Loading spaces" />}
        <span className="sb-space-name">{space?.name ?? "Loading…"}</span>
      </span>
      <span className="sb-section-actions sb-space-actions">
        <button
          type="button"
          className={`sb-icon-button sb-section-action${searchOpen ? " sb-icon-button-active" : ""}`}
          title="Filter pages"
          aria-label="Filter pages"
          aria-pressed={searchOpen}
          onClick={toggleSearch}
        >
          <Icon name="filter" size={14} />
        </button>
        <button
          type="button"
          className="sb-icon-button sb-section-action"
          title="New folder"
          aria-label="New folder"
          onClick={() => void create(null, "folder", "New folder")}
        >
          <Icon name="folderPlus" size={15} />
        </button>
        <button
          type="button"
          className="sb-icon-button sb-section-action"
          title="New page"
          aria-label="New page"
          onClick={() => void create(null, "page", "Untitled")}
        >
          <Icon name="plus" size={15} />
        </button>
      </span>
      {menuAt && space && (
        <SpaceMenu space={space} at={menuAt} canDelete={spaceCount > 1} onClose={() => setMenuAt(null)} />
      )}
    </div>
  );
}
