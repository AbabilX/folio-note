import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import { Add01Icon, ArrowLeft01Icon, ArrowRight01Icon, MinusSignIcon, Moon02Icon, ShuffleIcon, SparklesIcon, Sun01Icon } from "@hugeicons/core-free-icons";

const ICONS = {
  auto: SparklesIcon,
  light: Sun01Icon,
  dark: Moon02Icon,
  plus: Add01Icon,
  minus: MinusSignIcon,
  cycle: ShuffleIcon,
  back: ArrowLeft01Icon,
  next: ArrowRight01Icon,
} satisfies Record<string, IconSvgElement>;

export function PickerIcon({ name, size = 15 }: { name: keyof typeof ICONS; size?: number }) {
  return <HugeiconsIcon icon={ICONS[name]} size={size} strokeWidth={1.6} />;
}
