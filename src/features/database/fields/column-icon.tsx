import {
  ArrowDown01Icon, Calendar03Icon, CheckListIcon, CheckmarkCircle02Icon, CheckmarkSquare02Icon, Clock01Icon, File01Icon, HashtagIcon, Link01Icon,
  Tag01Icon, TextIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";

const ICONS: Record<string, IconSvgElement> = {
  ArrowDown01Icon, Calendar03Icon, CheckListIcon, CheckmarkCircle02Icon, CheckmarkSquare02Icon, Clock01Icon, File01Icon, HashtagIcon, Link01Icon,
  Tag01Icon, TextIcon,
};

export function columnIcon(name: string): IconSvgElement {
  return ICONS[name] ?? TextIcon;
}

export function ColumnIcon({ name, size = 15 }: { name: string; size?: number }) {
  return <HugeiconsIcon className="db-column-icon" icon={columnIcon(name)} size={size} strokeWidth={1.6} aria-hidden="true" />;
}
