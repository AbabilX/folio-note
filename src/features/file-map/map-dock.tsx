import { useRef, useState, type RefObject } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  Add01Icon,
  ArrowDown01Icon,
  ArrowUp01Icon,
  Cancel01Icon,
  FilterHorizontalIcon,
  FocusPointIcon,
  MinusSignIcon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import type { PopupAnchor } from "../../lib/popup-position/place-popup";
import { useFileMapStore, type FocusDepth } from "../../stores/file-map-store";
import { MapFilterPopover } from "./map-filter-popover";

interface MapDockProps {
  inputRef: RefObject<HTMLInputElement | null>;
  nodeCount: number;
  edgeCount: number;
  matchCount: number;
  matchIndex: number;
  spaceName: string;
  hasMultipleSpaces: boolean;
  activeFocusId: number | null;
  focusCandidateId: number | null;
  onStepMatch: (delta: number) => void;
  onFocusCandidate: (id: number, depth: FocusDepth) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onFit: () => void;
}

export function MapDock({
  inputRef,
  nodeCount,
  edgeCount,
  matchCount,
  matchIndex,
  spaceName,
  hasMultipleSpaces,
  activeFocusId,
  focusCandidateId,
  onStepMatch,
  onFocusCandidate,
  onZoomIn,
  onZoomOut,
  onFit,
}: MapDockProps) {
  const query = useFileMapStore((state) => state.query);
  const scope = useFileMapStore((state) => state.scope);
  const showFolders = useFileMapStore((state) => state.showFolders);
  const showFiles = useFileMapStore((state) => state.showFiles);
  const hideOrphans = useFileMapStore((state) => state.hideOrphans);
  const setQuery = useFileMapStore((state) => state.setQuery);

  const [filterAnchor, setFilterAnchor] = useState<PopupAnchor | null>(null);
  const [searchExpanded, setSearchExpanded] = useState(false);
  const filterBtnRef = useRef<HTMLButtonElement>(null);

  const hasQuery = query.trim().length > 0;
  const hasActiveFilter = scope === "all" || showFolders || !showFiles || hideOrphans || activeFocusId !== null;

  function toggleFilters() {
    if (filterAnchor) {
      setFilterAnchor(null);
      return;
    }
    const rect = filterBtnRef.current?.getBoundingClientRect();
    if (!rect) return;
    setFilterAnchor({ x: rect.left, y: rect.top, width: rect.width, height: rect.height });
  }

  function openCompactSearch() {
    setSearchExpanded(true);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  return (
    <>
      <div className={`fm-dock${searchExpanded || hasQuery ? " fm-dock-searching" : ""}`} role="toolbar" aria-label="File map controls">
        <button
          className="fm-dock-btn fm-compact-search-btn"
          title="Search map (/)"
          aria-label="Search map"
          onClick={openCompactSearch}
        >
          <HugeiconsIcon icon={Search01Icon} size={15} strokeWidth={1.7} />
        </button>

        <label className="fm-dock-search">
          <HugeiconsIcon icon={Search01Icon} size={14} strokeWidth={1.7} />
          <input
            ref={inputRef}
            value={query}
            placeholder="Find note… (/)"
            aria-label="Find note in map"
            spellCheck={false}
            onBlur={() => {
              if (!query.trim()) setSearchExpanded(false);
            }}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && matchCount > 0) {
                event.preventDefault();
                onStepMatch(event.shiftKey ? -1 : 1);
              } else if (event.key === "Escape") {
                event.stopPropagation();
                if (query) setQuery("");
                else {
                  setSearchExpanded(false);
                  inputRef.current?.blur();
                }
              }
            }}
          />
          {hasQuery && (
            <span className="fm-match-group">
              <span className="fm-match-count">{matchCount > 0 ? `${matchIndex + 1}/${matchCount}` : "0"}</span>
              {matchCount > 1 && (
                <>
                  <button className="fm-tiny-btn" title="Previous match (Shift+Enter)" aria-label="Previous match" onClick={() => onStepMatch(-1)}>
                    <HugeiconsIcon icon={ArrowUp01Icon} size={12} strokeWidth={1.9} />
                  </button>
                  <button className="fm-tiny-btn" title="Next match (Enter)" aria-label="Next match" onClick={() => onStepMatch(1)}>
                    <HugeiconsIcon icon={ArrowDown01Icon} size={12} strokeWidth={1.9} />
                  </button>
                </>
              )}
              <button className="fm-tiny-btn" title="Clear search" aria-label="Clear search" onClick={() => setQuery("")}>
                <HugeiconsIcon icon={Cancel01Icon} size={12} strokeWidth={1.9} />
              </button>
            </span>
          )}
        </label>

        <span className="fm-sep" />

        <button
          ref={filterBtnRef}
          className={`fm-dock-btn fm-filter-btn${filterAnchor || hasActiveFilter ? " fm-dock-btn-on" : ""}`}
          title="Filter & focus"
          aria-expanded={filterAnchor !== null}
          onClick={toggleFilters}
        >
          <HugeiconsIcon icon={FilterHorizontalIcon} size={15} strokeWidth={1.6} />
          <span className="fm-btn-text">Filters</span>
          {hasActiveFilter && <span className="fm-active-dot" aria-hidden="true" />}
        </button>

        <span className="fm-sep fm-hide-compact" />

        <div className="fm-zoom-group">
          <button className="fm-dock-btn fm-hide-compact" title="Zoom out (-)" aria-label="Zoom out" onClick={onZoomOut}>
            <HugeiconsIcon icon={MinusSignIcon} size={14} strokeWidth={1.7} />
          </button>
          <button className="fm-dock-btn" title="Fit map (0)" aria-label="Fit map" onClick={onFit}>
            <HugeiconsIcon icon={FocusPointIcon} size={14} strokeWidth={1.7} />
          </button>
          <button className="fm-dock-btn fm-hide-compact" title="Zoom in (+)" aria-label="Zoom in" onClick={onZoomIn}>
            <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={1.7} />
          </button>
        </div>

        <span className="fm-sep fm-wide-only" />
        <span className="fm-count fm-wide-only">
          {nodeCount} · {edgeCount} {edgeCount === 1 ? "link" : "links"}
        </span>
      </div>

      {filterAnchor && (
        <MapFilterPopover
          anchor={filterAnchor}
          spaceName={spaceName}
          hasMultipleSpaces={hasMultipleSpaces}
          activeFocusId={activeFocusId}
          focusCandidateId={focusCandidateId}
          onFocusCandidate={onFocusCandidate}
          onClose={() => setFilterAnchor(null)}
        />
      )}
    </>
  );
}
