import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";
import { useEffect, useRef } from "react";
import type { ShortcutActionId } from "../../../lib/shortcuts/actions";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";

interface MenuRowProps {
  icon: IconSvgElement;
  label: string;
  shortcut?: string;
  shortcutId?: ShortcutActionId;
  danger?: boolean;
  checked?: boolean;
  submenu?: boolean;
  active?: boolean;
  onHover?: () => void;
  onPick: () => void;
}

export function MenuRow({ icon, label, shortcut, shortcutId, danger, checked, submenu, active, onHover, onPick }: MenuRowProps) {
  const rowRef = useRef<HTMLButtonElement>(null);
  const liveShortcut = useShortcutLabel(shortcutId);
  const hint = shortcut ?? liveShortcut;
  const classes = ["pm-row", danger && "pm-row-danger", active && "pm-row-active"];

  useEffect(() => {
    if (active) rowRef.current?.scrollIntoView({ block: "nearest" });
  }, [active]);

  return (
    <button
      ref={rowRef}
      className={classes.filter(Boolean).join(" ")}
      role={checked === undefined ? "menuitem" : "menuitemcheckbox"}
      aria-checked={checked}
      onMouseEnter={onHover}
      onClick={onPick}
    >
      <span className="pm-row-icon">
        <HugeiconsIcon icon={icon} size={16} strokeWidth={1.6} />
      </span>
      <span className="pm-row-label">{label}</span>
      {hint && <span className="pm-row-shortcut">{hint}</span>}
      {checked && <HugeiconsIcon className="pm-row-mark" icon={Tick02Icon} size={15} strokeWidth={2} />}
      {submenu && <HugeiconsIcon className="pm-row-mark" icon={ArrowRight01Icon} size={14} strokeWidth={1.8} />}
    </button>
  );
}

export function MenuLine() {
  return <div className="pm-line" role="separator" />;
}
