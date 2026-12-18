import { PinIcon, PinOffIcon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";
import { MenuRow } from "../../page-menu";
import { useEssentialsStore } from "./essentials-store";
import { canPin, isPinned } from "./model/essentials-rules";

export function EssentialsMenuRow({ node, onClose }: { node: TreeNode; onClose: () => void }) {
  const pinned = useEssentialsStore((state) => isPinned(state.pins, node.id));
  const { pin, unpin } = useEssentialsStore.getState();

  if (!pinned && !canPin(node.kind)) return null;

  function toggle() {
    onClose();
    if (pinned) unpin(node.id);
    else pin(node.id);
  }

  return <MenuRow icon={pinned ? PinOffIcon : PinIcon} label={pinned ? "Remove from Essentials" : "Pin to Essentials"} onPick={toggle} />;
}
