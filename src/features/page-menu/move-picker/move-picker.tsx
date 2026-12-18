import { HugeiconsIcon } from "@hugeicons/react";
import { Folder01Icon, Home01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useMemo, useState } from "react";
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
  const [active, setActive] = useState(0);
  const targets = useMemo(() => filterTargets(moveTargets(nodes, movingId), query), [nodes, movingId, query]);
  const folderIds = useMemo(() => new Set(nodes.filter((node) => node.kind === "folder").map((node) => node.id)), [nodes]);
  const moving = nodes.find((node) => node.id === movingId);

  function choose(target: MoveTarget | undefined) {
    if (!target) return;
    close();
    const tree = useTreeStore.getState();
    tree.move(movingId, target.id, Number.MAX_SAFE_INTEGER);
    if (target.id !== null && !tree.openFolders.includes(target.id)) tree.toggleFolder(target.id);
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") close();
    if (event.key === "ArrowDown") setActive((index) => Math.min(index + 1, targets.length - 1));
    if (event.key === "ArrowUp") setActive((index) => Math.max(index - 1, 0));
    if (event.key === "Enter" && !event.nativeEvent.isComposing) choose(targets[active]);
    if (["ArrowDown", "ArrowUp", "Enter"].includes(event.key)) event.preventDefault();
  }

  return (
    <div className="pm-picker-backdrop" onMouseDown={close}>
      <div className="pm-picker" onMouseDown={(event) => event.stopPropagation()}>
        <input
          className="pm-picker-input"
          autoFocus
          spellCheck={false}
          placeholder={`Move “${moving?.title || "Untitled"}” to…`}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        <div className="pm-picker-list" role="listbox">
          {targets.length === 0 && <p className="pm-picker-empty">No place matches “{query.trim()}”</p>}
          {targets.map((target, index) => (
            <button
              key={target.id ?? "top"}
              role="option"
              aria-selected={index === active}
              className={`pm-picker-row${index === active ? " pm-picker-row-active" : ""}`}
              onMouseEnter={() => setActive(index)}
              onClick={() => choose(target)}
            >
              <HugeiconsIcon icon={targetIcon(target, folderIds)} size={15} strokeWidth={1.6} />
              <span className="pm-picker-title">{target.title}</span>
              {target.path && <span className="pm-picker-path">{target.path}</span>}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function MovePicker() {
  const movingId = useMoveStore((state) => state.movingId);
  if (movingId === null) return null;
  return <MovePickerBody key={movingId} movingId={movingId} />;
}
