import { useState, type MouseEvent } from "react";
import type { Space } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { Icon } from "../icons";
import { PopupMenu, type MenuPoint } from "../row-menu/popup-menu";
import { SpaceForm } from "./space-form";
import { SpaceMenu } from "./space-menu";

export function SpaceSwitcher() {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const { switchTo, create } = useSpacesStore.getState();
  const [menu, setMenu] = useState<{ space: Space; at: MenuPoint } | null>(null);
  const [newAt, setNewAt] = useState<MenuPoint | null>(null);

  function pointAbove(event: MouseEvent) {
    const box = event.currentTarget.getBoundingClientRect();
    return { x: box.left, y: box.top - 236 };
  }

  return (
    <nav className="sb-spaces" aria-label="Spaces">
      {spaces.map((space) => (
        <button
          key={space.id}
          className={`sb-space-dot${space.id === activeSpaceId ? " sb-space-dot-active" : ""}`}
          title={space.name}
          onClick={() => switchTo(space.id)}
          onContextMenu={(event) => {
            event.preventDefault();
            setMenu({ space, at: pointAbove(event) });
          }}
        >
          {space.icon}
        </button>
      ))}
      <button className="sb-space-dot sb-space-add" title="New space" onClick={(event) => setNewAt(pointAbove(event))}>
        <Icon name="plus" size={13} />
      </button>
      {menu && (
        <SpaceMenu space={menu.space} at={menu.at} canDelete={spaces.length > 1} onClose={() => setMenu(null)} />
      )}
      {newAt && (
        <PopupMenu at={newAt} onClose={() => setNewAt(null)}>
          <SpaceForm
            submitLabel="Create"
            onCancel={() => setNewAt(null)}
            onSubmit={(name, icon) => {
              setNewAt(null);
              create(name, icon);
            }}
          />
        </PopupMenu>
      )}
    </nav>
  );
}
