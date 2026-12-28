import { Add01Icon, File02Icon, FolderAddIcon, PaintBoardIcon, SidebarLeftIcon, LayoutTable01Icon, Upload04Icon } from "@hugeicons/core-free-icons";
import { useLayoutStore } from "../../../stores/layout-store";
import { useSpacesStore } from "../../../stores/spaces-store";
import { useTreeStore } from "../../../stores/tree-store";
import { openTemplatePicker } from "../../new-item";
import { createDatabase } from "../../new-item/create-database";
import { MenuLine, MenuRow } from "../../page-menu";
import { openThemePicker } from "../../space-theme";
import { pickFiles } from "../row-menu/pick-files";
import { PopupMenu, type MenuPoint } from "../row-menu/popup-menu";

function collapseSidebar() {
  const layout = useLayoutStore.getState();
  if (layout.leftOpen) layout.toggle("left");
}

interface SidebarContextMenuProps {
  at: MenuPoint;
  onClose: () => void;
}

export function SidebarContextMenu({ at, onClose }: SidebarContextMenuProps) {
  const tree = useTreeStore.getState();

  function run(action: () => void) {
    onClose();
    action();
  }

  async function upload() {
    onClose();
    const files = await pickFiles();
    if (files.length > 0) tree.uploadFiles(null, files);
  }

  function editTheme() {
    const spaceId = useSpacesStore.getState().activeSpaceId;
    onClose();
    if (spaceId !== null) openThemePicker(spaceId, at);
  }

  return (
    <PopupMenu at={at} onClose={onClose}>
      <MenuRow icon={Add01Icon} label="New page" shortcutId="new-page" onPick={() => run(() => tree.create(null, "page", "Untitled"))} />
      <MenuRow icon={File02Icon} label="New page from template…" shortcutId="new-from-template" onPick={() => run(openTemplatePicker)} />
      <MenuRow icon={LayoutTable01Icon} label="New database" onPick={() => run(() => createDatabase(null))} />
      <MenuRow icon={FolderAddIcon} label="New folder" shortcutId="new-folder" onPick={() => run(() => tree.create(null, "folder", "New folder"))} />
      <MenuRow icon={Upload04Icon} label="Upload files…" onPick={upload} />
      <MenuLine />
      <MenuRow icon={PaintBoardIcon} label="Theme…" onPick={editTheme} />
      <MenuLine />
      <MenuRow
        icon={SidebarLeftIcon}
        label="Collapse sidebar"
        shortcutId="toggle-sidebar"
        onPick={() => run(collapseSidebar)}
      />
    </PopupMenu>
  );
}
