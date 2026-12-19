import { HugeiconsIcon } from "@hugeicons/react";
import { ChartNetworkIcon } from "@hugeicons/core-free-icons";
import { useShortcutLabel } from "../../lib/shortcuts/use-shortcut-label";
import { useFileMapStore } from "../../stores/file-map-store";

export function FileMapButton() {
  const open = useFileMapStore((state) => state.open);
  const toggleMap = useFileMapStore((state) => state.toggleMap);
  const keys = useShortcutLabel("toggle-file-map");
  const title = keys ? `File map (${keys})` : "File map";

  return (
    <button
      className={`sb-bar-button${open ? " sb-bar-button-active" : ""}`}
      title={title}
      aria-label="File map"
      aria-pressed={open}
      onClick={toggleMap}
    >
      <HugeiconsIcon icon={ChartNetworkIcon} size={17} strokeWidth={1.6} />
    </button>
  );
}
