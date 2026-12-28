import { useState, type MouseEvent } from "react";
import type { Space } from "../../../lib/types";
import { useSpacesStore } from "../../../stores/spaces-store";
import { PopupMenu, type MenuPoint } from "../row-menu/popup-menu";
import "./space-reorder.css";
import { SpaceForm } from "./space-form";
import { SpaceList } from "./space-list";
import { SpaceMenu } from "./space-menu";
import { useSpaceReorder } from "./use-space-reorder";

const MAX_VISIBLE_STACK = 4;

function anchorOf(event: MouseEvent): MenuPoint {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: box.left, y: box.top, width: box.width, height: box.height };
}

function pickStackedSpaces(spaces: Space[], activeSpaceId: number | null): { shown: Space[]; overflow: number } {
  if (spaces.length <= MAX_VISIBLE_STACK) return { shown: spaces, overflow: 0 };
  const active = spaces.find((space) => space.id === activeSpaceId);
  const rest = spaces.filter((space) => space.id !== activeSpaceId).slice(0, active ? MAX_VISIBLE_STACK - 1 : MAX_VISIBLE_STACK);
  const shown = active ? [...rest, active] : rest;
  return { shown, overflow: spaces.length - shown.length };
}

export function SpaceSwitcher() {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const { switchTo, create } = useSpacesStore.getState();
  const [menu, setMenu] = useState<{ space: Space; at: MenuPoint } | null>(null);
  const [listAt, setListAt] = useState<MenuPoint | null>(null);
  const [creating, setCreating] = useState(false);
  const reorder = useSpaceReorder();

  if (spaces.length === 0) return null;

  const { shown, overflow } = pickStackedSpaces(spaces, activeSpaceId);

  function closeList() {
    setListAt(null);
    setCreating(false);
  }

  return (
    <nav className="sb-space-stack" aria-label="Spaces">
      {shown.map((space, index) => {
        const active = space.id === activeSpaceId;
        return (
          <button
            key={space.id}
            type="button"
            className={`sb-space-chip${active ? " sb-space-chip-active" : ""}${reorder.dragClassFor(space)}`}
            style={{ zIndex: active ? shown.length + 1 : index + 1 }}
            title={space.name}
            aria-label={space.name}
            aria-current={active ? "page" : undefined}
            {...reorder.dragPropsFor(space)}
            onClick={(event) => {
              if (active) {
                setCreating(false);
                setListAt(anchorOf(event));
              } else {
                switchTo(space.id);
              }
            }}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
              setMenu({ space, at: anchorOf(event) });
            }}
          >
            <span className="sb-space-chip-glyph" aria-hidden="true">{space.icon || "·"}</span>
          </button>
        );
      })}
      {overflow > 0 && (
        <button
          type="button"
          className="sb-space-chip sb-space-chip-more"
          title={`${overflow} more spaces`}
          aria-label={`Show ${overflow} more spaces`}
          onClick={(event) => {
            setCreating(false);
            setListAt(anchorOf(event));
          }}
        >
          +{overflow}
        </button>
      )}
      {menu && (
        <SpaceMenu space={menu.space} at={menu.at} canDelete={spaces.length > 1} onClose={() => setMenu(null)} />
      )}
      {listAt && (
        <PopupMenu at={listAt} preferred="above" onClose={closeList}>
          {creating ? (
            <SpaceForm
              submitLabel="Create"
              onCancel={closeList}
              onSubmit={(name, icon) => {
                closeList();
                void create(name, icon);
              }}
            />
          ) : (
            <SpaceList
              spaces={spaces}
              activeSpaceId={activeSpaceId}
              reorder={reorder}
              onPick={(id) => {
                closeList();
                switchTo(id);
              }}
              onNew={() => setCreating(true)}
              onClose={closeList}
            />
          )}
        </PopupMenu>
      )}
    </nav>
  );
}
