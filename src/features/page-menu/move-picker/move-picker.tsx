import { HugeiconsIcon } from "@hugeicons/react";
import { Folder01Icon, Home01Icon, Note01Icon, Search01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
import { CenterDialog, DialogEmpty, DialogList, DialogRow, useListNavigation } from "../../../components/center-dialog";
import { useTreeStore } from "../../../stores/tree-store";
import { filterTargets, moveTargets, type MoveTarget } from "../model/move-targets";
import { useMoveStore } from "./move-store";
import "./move-picker.css";

function targetIcon(target: MoveTarget, folderIds: Set<number>) {
  if (target.id === null) return Home01Icon;
  return folderIds.has(target.id) ? Folder01Icon : Note01Icon;
}

function MovePickerBody({ movingId }: { movingId: number }) {
  const nodes = useTreeStore((state) => state.nodes);
  const close = useMoveStore((state) => state.close);
  const [query, setQuery] = useState("");
  const targets = useMemo(() => filterTargets(moveTargets(nodes, movingId), query), [nodes, movingId, query]);
  const folderIds = useMemo(() => new Set(nodes.filter((node) => node.kind === "folder").map((node) => node.id)), [nodes]);
  const moving = nodes.find((node) => node.id === movingId);

  function choose(target: MoveTarget) {
    close();
    const tree = useTreeStore.getState();
    tree.move(movingId, target.id, Number.MAX_SAFE_INTEGER);
    if (target.id !== null && !tree.openFolders.includes(target.id)) tree.toggleFolder(target.id);
  }

  const { active, setActive, resultsRef, handleSearchKeys } = useListNavigation(targets, choose);

  function changeQuery(value: string) {
    setQuery(value);
    setActive(0);
  }

  return (
    <CenterDialog
      open
      onClose={close}
      title={`Move “${moving?.title || "Untitled"}” to…`}
      searchPlaceholder="Search folders and pages"
      onSearch={changeQuery}
      onSearchKeyDown={handleSearchKeys}
      footer={<span className="cd-footer-note">↑↓ to move · Enter to choose · Esc to cancel</span>}
    >
      <div className="cd-results" ref={resultsRef}>
        {targets.length === 0 ? (
          <DialogEmpty
            icon={<HugeiconsIcon icon={Search01Icon} size={28} strokeWidth={1.4} />}
            title="No place matches"
            hint={`Nothing is called “${query.trim()}”.`}
          />
        ) : (
          <DialogList>
            {targets.map((target, index) => (
              <DialogRow
                key={target.id ?? "top"}
                icon={<HugeiconsIcon icon={targetIcon(target, folderIds)} size={15} strokeWidth={1.6} />}
                title={target.title}
                trailing={target.path && <span className="pm-picker-path">{target.path}</span>}
                selected={index === active}
                onSelect={() => choose(target)}
              />
            ))}
          </DialogList>
        )}
      </div>
    </CenterDialog>
  );
}

export function MovePicker() {
  const movingId = useMoveStore((state) => state.movingId);
  if (movingId === null) return null;
  return <MovePickerBody key={movingId} movingId={movingId} />;
}
