import { useState, type CSSProperties, type MouseEvent } from "react";
import { IconPicker } from "../../node-icon";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { useIsDatabase } from "../../database/store/use-is-database";
import { useRowDrop } from "../drag-drop/use-row-drop";
import { Icon, NodeIcon } from "../icons";
import { openBeside, type MenuPoint } from "../../page-menu";
import { RowMenu } from "../row-menu/row-menu";
import { indentDepth, roomBelow } from "../tree/depth-limit";
import { RenameInput } from "./rename-input";
import { rowIcon } from "./row-icon";
import "./fold-hint.css";

interface TreeRowProps {
  node: TreeNode;
  depth: number;
  hasChildren: boolean;
  isOpen: boolean;
}

export function TreeRow({ node, depth, hasChildren, isOpen }: TreeRowProps) {
  const [renamingHere, setRenaming] = useState(false);
  const renamingFromMenu = useTreeStore((state) => state.renamingId === node.id);
  const roomInside = node.kind !== "file" && roomBelow(depth + 1);
  const renaming = renamingHere || renamingFromMenu;
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  const [pickingIcon, setPickingIcon] = useState(false);
  const selected = useTreeStore((state) => state.selectedId === node.id);
  const { select, toggleFolder, create, rename } = useTreeStore.getState();
  const { hover, dragProps } = useRowDrop(node);
  const isDatabase = useIsDatabase(node.id);

  function open(event: MouseEvent) {
    if (event.altKey && node.kind !== "folder") return openBeside(node);
    if (node.kind === "page") select(node.id);
    if (node.kind === "folder") {
      toggleFolder(node.id);
      useTreeStore.getState().setTarget(node.id);
    }
    if (node.kind === "file" && node.attachment_id) useViewerStore.getState().openById(node.attachment_id);
  }

  function finishRename(title: string | null) {
    setRenaming(false);
    useTreeStore.getState().setRenaming(null);
    if (title) rename(node.id, title, node.icon);
  }

  function changeIcon(icon: string) {
    setPickingIcon(false);
    rename(node.id, node.title, icon);
  }

  const useNestedDot = depth > 0 && node.kind === "page" && !node.icon && !hasChildren && !isDatabase;
  const classes = [
    "sb-row",
    node.kind === "folder" && "sb-row-folder",
    selected && "sb-row-selected",
    menuAt && "sb-row-menu-open",
    hover && `sb-drop-${hover}`,
  ];

  return (
    <>
      <div
        className={classes.filter(Boolean).join(" ")}
        style={{ "--depth": indentDepth(depth) } as CSSProperties}
        onClick={open}
        onDoubleClick={() => node.kind !== "file" && setRenaming(true)}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setMenuAt({ x: event.clientX, y: event.clientY });
        }}
        {...dragProps}
        draggable={!renaming}
      >
        <span className={`sb-row-icon${hasChildren ? " sb-row-icon-folds" : ""}`}>
          <span className="sb-row-glyph">
            {useNestedDot ? (
              <span className={`sb-row-dot${selected ? " sb-row-dot-active" : ""}`} aria-hidden="true" />
            ) : (
              <NodeIcon icon={rowIcon(node, isOpen, isDatabase)} />
            )}
          </span>
          {hasChildren && (
            <button
              className={`sb-chevron${isOpen ? " sb-chevron-open" : ""}`}
              onClick={(event) => {
                event.stopPropagation();
                toggleFolder(node.id);
              }}
              aria-label={isOpen ? "Collapse" : "Expand"}
            >
              <Icon name="chevron" size={13} />
            </button>
          )}
        </span>
        {renaming ? (
          <RenameInput initial={node.title} onDone={finishRename} />
        ) : (
          <span className="sb-row-title">{node.title || "Untitled"}</span>
        )}
        {node.locked && !renaming && (
          <span className="sb-row-lock" title="Locked">
            <Icon name="lock" size={12} />
          </span>
        )}
        {hasChildren && !renaming && (
          <button
            className={`sb-fold-hint${isOpen ? " sb-fold-hint-open" : ""}`}
            tabIndex={-1}
            aria-hidden="true"
            onClick={(event) => {
              event.stopPropagation();
              toggleFolder(node.id);
            }}
          >
            <Icon name="chevron" size={11} />
          </button>
        )}
        <span className="sb-row-actions" onClick={(event) => event.stopPropagation()}>
          {roomInside && (
            <button className="sb-icon-button" title={isDatabase ? "New row" : "New page inside"} onClick={() => create(node.id, "page", "Untitled")}>
              <Icon name="plus" size={15} />
            </button>
          )}
          <button className="sb-icon-button" title="More" onClick={(event) => {
            const box = event.currentTarget.getBoundingClientRect();
            setMenuAt({ x: box.left, y: box.bottom + 4 });
          }}>
            <Icon name="more" size={15} />
          </button>
        </span>
        {menuAt && (
          <RowMenu node={node} at={menuAt} onRename={() => setRenaming(true)} onChangeIcon={() => setPickingIcon(true)} onClose={() => setMenuAt(null)} />
        )}
      </div>
      {pickingIcon && <IconPicker value={node.icon} onPick={changeIcon} onRemove={() => changeIcon("")} onClose={() => setPickingIcon(false)} />}
    </>
  );
}
