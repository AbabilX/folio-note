import { Fragment, useMemo } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { NodeIcon } from "../../sidebar/icons";
import { rowIcon } from "../../sidebar/tree-row/row-icon";
import { collapseCrumbs, pathTo } from "./model/breadcrumb";

const MAX_CRUMBS = 4;

export function Breadcrumb({ pageId }: { pageId: number }) {
  const nodes = useTreeStore((state) => state.nodes);
  const crumbs = useMemo(() => collapseCrumbs(pathTo(nodes, pageId), MAX_CRUMBS), [nodes, pageId]);

  function open(id: number, kind: string) {
    const tree = useTreeStore.getState();
    if (kind === "page") tree.select(id);
    if (kind === "folder" && !tree.openFolders.includes(id)) tree.toggleFolder(id);
  }

  return (
    <nav className="ph-crumbs" aria-label="Page path" data-tauri-drag-region>
      {crumbs.map((node, index) => (
        <Fragment key={node ? node.id : "gap"}>
          {index > 0 && <span className="ph-crumb-slash">/</span>}
          {node ? (
            <button className="ph-crumb" title={node.title || "Untitled"} onClick={() => open(node.id, node.kind)}>
              <span className="ph-crumb-icon"><NodeIcon icon={rowIcon(node, false)} /></span>
              <span className="ph-crumb-title">{node.title || "Untitled"}</span>
            </button>
          ) : (
            <span className="ph-crumb-gap">…</span>
          )}
        </Fragment>
      ))}
    </nav>
  );
}
