import { useMemo, useState } from "react";
import { CenterDialog, DialogEmpty, DialogList, DialogRow, useListNavigation } from "../../components/center-dialog";
import { useSpacesStore } from "../../stores/spaces-store";
import { spaceMatches } from "./model/space-matches";
import { useRecentStore } from "./recent-store";
import "./space-dialog.css";

export function SpaceDialog({ onClose }: { onClose: () => void }) {
  const spaces = useSpacesStore((state) => state.spaces);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  const recentIds = useRecentStore((state) => state.spaceIds);
  const [query, setQuery] = useState("");
  const matches = useMemo(() => spaceMatches(spaces, recentIds, query), [spaces, recentIds, query]);
  const { active, setActive, resultsRef, handleSearchKeys } = useListNavigation(matches, (space) => choose(space.id));

  function choose(id: number) {
    const state = useSpacesStore.getState();
    onClose();
    if (id !== state.activeSpaceId && state.spaces.some((space) => space.id === id)) state.switchTo(id);
  }

  return (
    <CenterDialog
      open
      onClose={onClose}
      title="Switch space"
      width={460}
      searchPlaceholder="Search spaces…"
      searchValue={query}
      onSearch={(value) => {
        setQuery(value);
        setActive(0);
      }}
      onSearchKeyDown={handleSearchKeys}
    >
      <div className="cd-results space-picker-results" ref={resultsRef}>
        {matches.length === 0 ? <DialogEmpty title="No matching spaces" /> : (
          <DialogList>
            {matches.map((space, index) => (
              <DialogRow
                key={space.id}
                icon={<span aria-hidden="true">{space.icon || "·"}</span>}
                title={space.name}
                subtitle={space.id === activeSpaceId ? "Current space" : undefined}
                selected={index === active}
                onSelect={() => choose(space.id)}
              />
            ))}
          </DialogList>
        )}
      </div>
    </CenterDialog>
  );
}
