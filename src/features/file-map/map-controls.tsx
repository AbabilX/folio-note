import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  Cancel01Icon,
  FocusPointIcon,
  Folder01Icon,
  Globe02Icon,
  MinusSignIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { useFileMapStore } from "../../stores/file-map-store";

interface MapControlsProps {
  nodeCount: number;
  edgeCount: number;
  spaceName: string;
  hasMultipleSpaces: boolean;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
}

export function MapControls({
  nodeCount,
  edgeCount,
  spaceName,
  hasMultipleSpaces,
  onZoomIn,
  onZoomOut,
  onFit,
}: MapControlsProps) {
  const scope = useFileMapStore((state) => state.scope);
  const showFolders = useFileMapStore((state) => state.showFolders);
  const query = useFileMapStore((state) => state.query);
  const setScope = useFileMapStore((state) => state.setScope);
  const toggleFolders = useFileMapStore((state) => state.toggleFolders);
  const setQuery = useFileMapStore((state) => state.setQuery);

  return (
    <>
      <div className="fm-pill fm-pill-top">
        <label className="fm-search">
          <HugeiconsIcon icon={Search01Icon} size={14} strokeWidth={1.7} />
          <input
            value={query}
            placeholder="Filter map…"
            aria-label="Filter map nodes"
            spellCheck={false}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape" && query) {
                event.stopPropagation();
                setQuery("");
              }
            }}
          />
          {query && (
            <button className="fm-clear" title="Clear filter" aria-label="Clear filter" onClick={() => setQuery("")}>
              <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={1.8} />
            </button>
          )}
        </label>
        <span className="fm-sep" />
        {hasMultipleSpaces && (
          <button
            className={`fm-toggle${scope === "all" ? " fm-toggle-on" : ""}`}
            title={scope === "all" ? `Switch to ${spaceName}` : "Show all spaces"}
            aria-pressed={scope === "all"}
            onClick={() => setScope(scope === "all" ? "space" : "all")}
          >
            <HugeiconsIcon icon={Globe02Icon} size={14} strokeWidth={1.6} />
            <span>{scope === "all" ? "All spaces" : spaceName}</span>
          </button>
        )}
        <button
          className={`fm-toggle${showFolders ? " fm-toggle-on" : ""}`}
          title={showFolders ? "Hide folder lines" : "Show folders and folder lines"}
          aria-pressed={showFolders}
          onClick={toggleFolders}
        >
          <HugeiconsIcon icon={Folder01Icon} size={14} strokeWidth={1.6} />
          <span>Folders</span>
        </button>
      </div>

      <div className="fm-pill fm-pill-bottom">
        <span className="fm-count">
          {nodeCount} {nodeCount === 1 ? "item" : "items"} · {edgeCount} {edgeCount === 1 ? "link" : "links"}
        </span>
        <span className="fm-sep" />
        <button className="fm-zoom-btn" title="Zoom out (-)" aria-label="Zoom out" onClick={onZoomOut}>
          <HugeiconsIcon icon={MinusSignIcon} size={14} strokeWidth={1.7} />
        </button>
        <button className="fm-zoom-btn" title="Fit map (0)" aria-label="Fit map" onClick={onFit}>
          <HugeiconsIcon icon={FocusPointIcon} size={14} strokeWidth={1.7} />
        </button>
        <button className="fm-zoom-btn" title="Zoom in (+)" aria-label="Zoom in" onClick={onZoomIn}>
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.7} />
        </button>
      </div>
    </>
  );
}
