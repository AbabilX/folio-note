import { useState, type MouseEvent } from "react";
import type { Space } from "../../../lib/types";
import { SettingsGearIcon, openSettings } from "../../settings";
import { useSettingsStore } from "../../../stores/settings-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { TrashButton } from "../../page-menu";
import { Icon } from "../icons";
import { PopupMenu, type MenuPoint } from "../row-menu/popup-menu";
import { SpaceForm } from "./space-form";
import { SpaceMenu } from "./space-menu";

function anchorOf(event: MouseEvent): MenuPoint {
  const box = event.currentTarget.getBoundingClientRect();
  return { x: box.left, y: box.top, width: box.width, height: box.height };
}

export function SpaceSwitcher() {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const showDots = useSettingsStore((state) => state.showSpaceDots);
  const settingsKeys = useShortcutLabel("open-settings");
  const { switchTo, create } = useSpacesStore.getState();
  const [menu, setMenu] = useState<{ space: Space; at: MenuPoint } | null>(null);
  const [newAt, setNewAt] = useState<MenuPoint | null>(null);

  return (
    <nav className="sb-bar" aria-label="Spaces">
      <button className="sb-bar-button" title={settingsKeys ? `Settings (${settingsKeys})` : "Settings"} onClick={openSettings}>
        <SettingsGearIcon size={17} />
      </button>
      <TrashButton />
      <div className="sb-dots">
        {showDots && spaces.map((space) => {
          const active = space.id === activeSpaceId;
          return (
            <button
              key={space.id}
              className={`sb-dot${active ? " sb-dot-active" : ""}`}
              title={space.name}
              aria-label={space.name}
              aria-current={active}
              onClick={() => switchTo(space.id)}
              onContextMenu={(event) => {
                event.preventDefault();
                setMenu({ space, at: anchorOf(event) });
              }}
            >
              {active ? space.icon : <span className="sb-dot-mark" />}
            </button>
          );
        })}
      </div>
      <button className="sb-bar-button" title="New space" onClick={(event) => setNewAt(anchorOf(event))}>
        <Icon name="plus" size={17} />
      </button>
      {menu && (
        <SpaceMenu space={menu.space} at={menu.at} canDelete={spaces.length > 1} onClose={() => setMenu(null)} />
      )}
      {newAt && (
        <PopupMenu at={newAt} preferred="above" onClose={() => setNewAt(null)}>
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
