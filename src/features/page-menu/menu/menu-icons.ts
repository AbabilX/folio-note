import type { IconSvgElement } from "@hugeicons/react";
import {
  AiMagicIcon, ArrowExpand01Icon, ArrowMoveUpRightIcon, BrowserIcon, CodeIcon, Copy01Icon, Copy02Icon,
  Delete02Icon, Download04Icon, FileExportIcon, File01Icon, Pdf01Icon, Link01Icon, MaximizeScreenIcon, MoreHorizontalCircle01Icon, PaintBrush01Icon,
  PencilEdit01Icon, SidebarRightIcon, SparklesIcon, SquareArrowUpRightIcon, SquareLock01Icon, StarIcon,
  StarOffIcon, TextFontIcon, TextIcon, TextSmallcapsIcon, TimeHalfPassIcon,
} from "@hugeicons/core-free-icons";
import type { MenuAction } from "../model/menu-items";

export const MENU_ICONS: Record<MenuAction, IconSvgElement> = {
  favorite: StarIcon,
  unfavorite: StarOffIcon,
  "copy-link": Link01Icon,
  "copy-contents": Copy02Icon,
  duplicate: Copy01Icon,
  rename: PencilEdit01Icon,
  move: ArrowMoveUpRightIcon,
  history: TimeHalfPassIcon,
  appearance: PaintBrush01Icon,
  "font-default": TextFontIcon,
  "font-serif": TextIcon,
  "font-mono": CodeIcon,
  "small-text": TextSmallcapsIcon,
  "full-width": ArrowExpand01Icon,
  ai: SparklesIcon,
  "send-to-agent": AiMagicIcon,
  "copy-for-ai": Copy02Icon,
  lock: SquareLock01Icon,
  trash: Delete02Icon,
  more: MoreHorizontalCircle01Icon,
  export: Download04Icon,
  "export-md": FileExportIcon,
  "export-docx": File01Icon,
  "export-pdf": Pdf01Icon,
  "open-tab": SquareArrowUpRightIcon,
  "open-window": BrowserIcon,
  "open-side": SidebarRightIcon,
  "open-full": MaximizeScreenIcon,
};
