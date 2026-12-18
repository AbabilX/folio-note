import { HugeiconsIcon } from "@hugeicons/react";
import {
  AiChat02Icon,
  Database01Icon,
  Edit02Icon,
  InformationCircleIcon,
  KeyboardIcon,
  PaintBoardIcon,
  Settings01Icon,
  SidebarLeftIcon,
  SquareLock02Icon,
  UserCircleIcon,
} from "@hugeicons/core-free-icons";
import type { SectionId } from "../model/sections";

const SECTION_ICONS: Record<SectionId, { icon: typeof Settings01Icon; color: string }> = {
  general: { icon: Settings01Icon, color: "#8e8e93" },
  profile: { icon: UserCircleIcon, color: "#d1477a" },
  privacy: { icon: SquareLock02Icon, color: "#4a5568" },
  appearance: { icon: PaintBoardIcon, color: "#3b6ef5" },
  editor: { icon: Edit02Icon, color: "#ee7b30" },
  sidebar: { icon: SidebarLeftIcon, color: "#7c5cf0" },
  agents: { icon: AiChat02Icon, color: "#2f9e5b" },
  data: { icon: Database01Icon, color: "#1e9aa8" },
  shortcuts: { icon: KeyboardIcon, color: "#636366" },
  about: { icon: InformationCircleIcon, color: "#5a6b8c" },
};

export function SectionIcon({ id }: { id: SectionId }) {
  const { icon, color } = SECTION_ICONS[id];
  return (
    <span className="st-nav-icon" style={{ background: color }}>
      <HugeiconsIcon icon={icon} size={14} strokeWidth={1.8} color="#fff" />
    </span>
  );
}
