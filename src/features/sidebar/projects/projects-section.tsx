import { useEffect, useMemo, useState } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { IconPicker } from "../../node-icon";
import { Icon } from "../icons";
import { RowMenu } from "../row-menu/row-menu";
import type { MenuPoint } from "../row-menu/popup-menu";
import { ProjectCubeIcon } from "./project-cube-icon";
import { firstPageInside, projectItemsOf, type ProjectItem } from "./project-helpers";
import { useProjectsStore } from "./projects-store";

const AGE_REFRESH_MS = 60_000;

function isInsideProject(nodes: TreeNode[], projectId: number, selectedId: number | null): boolean {
  if (selectedId === null) return false;
  if (selectedId === projectId) return true;
  const byId = new Map<number, TreeNode>(nodes.map((node) => [node.id, node]));
  let cursor = byId.get(selectedId)?.parent_id ?? null;
  let hops = 0;
  while (cursor !== null && hops < 32) {
    if (cursor === projectId) return true;
    cursor = byId.get(cursor)?.parent_id ?? null;
    hops += 1;
  }
  return false;
}

function ProjectRow({ item, active }: { item: ProjectItem; active: boolean }) {
  const [menuAt, setMenuAt] = useState<MenuPoint | null>(null);
  const [pickingIcon, setPickingIcon] = useState(false);

  function openProject() {
    const tree = useTreeStore.getState();
    if (item.node.kind === "page") {
      tree.select(item.node.id);
      return;
    }
    if (!tree.openFolders.includes(item.node.id)) tree.toggleFolder(item.node.id);
    const firstPage = firstPageInside(tree.nodes, item.node.id);
    if (firstPage) tree.select(firstPage.id);
    else tree.setTarget(item.node.id);
  }

  function changeIcon(icon: string) {
    setPickingIcon(false);
    void useTreeStore.getState().rename(item.node.id, item.node.title, icon);
  }

  return (
    <>
      <button
        type="button"
        className={`sb-row sb-project-row${active ? " sb-row-selected" : ""}${menuAt ? " sb-row-menu-open" : ""}`}
        onClick={openProject}
        onContextMenu={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setMenuAt({ x: event.clientX, y: event.clientY });
        }}
      >
        <span className="sb-row-icon" aria-hidden="true">
          <ProjectCubeIcon color={item.color} size={15} />
        </span>
        <span className="sb-row-title">{item.node.title || "Untitled"}</span>
        {item.ageLabel && <span className="sb-project-age">{item.ageLabel}</span>}
      </button>
      {menuAt && (
        <RowMenu
          node={item.node}
          at={menuAt}
          onRename={() => useTreeStore.getState().setRenaming(item.node.id)}
          onChangeIcon={() => setPickingIcon(true)}
          onClose={() => setMenuAt(null)}
        />
      )}
      {pickingIcon && (
        <IconPicker
          value={item.node.icon}
          onPick={changeIcon}
          onRemove={() => changeIcon("")}
          onClose={() => setPickingIcon(false)}
        />
      )}
    </>
  );
}

export function ProjectsSection() {
  const nodes = useTreeStore((state) => state.nodes);
  const selectedId = useTreeStore((state) => state.selectedId);
  const entries = useProjectsStore((state) => state.entries);
  const collapsed = useProjectsStore((state) => state.collapsed);
  const toggleCollapsed = useProjectsStore((state) => state.toggleCollapsed);
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), AGE_REFRESH_MS);
    return () => window.clearInterval(timer);
  }, []);

  const items = useMemo(() => projectItemsOf(nodes, entries, nowMs), [nodes, entries, nowMs]);

  async function createProject() {
    const created = await useTreeStore.getState().create(null, "folder", "New project");
    if (!created) return;
    useProjectsStore.getState().addProject(created.id);
    if (useProjectsStore.getState().collapsed) useProjectsStore.getState().toggleCollapsed();
    useTreeStore.getState().setRenaming(created.id);
  }

  return (
    <section className="sb-section sb-projects" aria-label="Projects">
      <div className="sb-section-head">
        <button
          type="button"
          className="sb-section-label"
          aria-expanded={!collapsed}
          onClick={toggleCollapsed}
        >
          <span>Projects</span>
        </button>
        <div className="sb-section-actions">
          <button
            type="button"
            className="sb-icon-button sb-section-action"
            title="New project"
            aria-label="New project"
            onClick={() => void createProject()}
          >
            <Icon name="plus" size={14} />
          </button>
        </div>
      </div>
      {!collapsed && items.length > 0 && (
        <div className="sb-projects-list">
          {items.map((item) => (
            <ProjectRow
              key={item.node.id}
              item={item}
              active={isInsideProject(nodes, item.node.id, selectedId)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
