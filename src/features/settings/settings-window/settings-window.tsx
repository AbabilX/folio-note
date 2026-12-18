import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon } from "@hugeicons/core-free-icons";
import { SectionView } from "./section-view";
import { SettingsNav } from "./settings-nav";
import { useSettingsWindow } from "./window-store";

export function SettingsWindow() {
  const open = useSettingsWindow((state) => state.open);
  const section = useSettingsWindow((state) => state.section);
  const close = useSettingsWindow((state) => state.close);
  if (!open) return null;

  return (
    <div className="st-overlay" onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <div className="st-window" role="dialog" aria-modal="true" aria-label="Settings">
        <button className="st-close" aria-label="Close settings" title="Close (Esc)" onClick={close}>
          <HugeiconsIcon icon={Cancel01Icon} size={14} strokeWidth={1.8} />
        </button>
        <SettingsNav />
        <SectionView key={section} id={section} />
      </div>
    </div>
  );
}
