import { CubeIcon } from "@hugeicons/core-free-icons";
import type { TreeNode } from "../../../lib/types";
import { MenuRow } from "../../page-menu";
import { PROJECT_SWATCH_HEX } from "./project-cube-icon";
import { PROJECT_COLORS, useProjectsStore, type ProjectColor } from "./projects-store";

interface ProjectsMenuRowProps {
  node: TreeNode;
  onClose: () => void;
}

export function ProjectsMenuRow({ node, onClose }: ProjectsMenuRowProps) {
  const entry = useProjectsStore((state) => state.entries[node.id]);
  if (node.kind === "file") return null;

  function toggle() {
    onClose();
    useProjectsStore.getState().toggleProject(node.id);
  }

  function pickColor(color: ProjectColor) {
    useProjectsStore.getState().setColor(node.id, color);
    onClose();
  }

  return (
    <>
      <MenuRow
        icon={CubeIcon}
        label={entry ? "Remove from Projects" : "Add to Projects"}
        onPick={toggle}
      />
      {entry && (
        <div className="sb-project-swatches" role="group" aria-label="Project color">
          {PROJECT_COLORS.map((color) => (
            <button
              key={color}
              type="button"
              className={`sb-project-swatch${entry.color === color ? " sb-project-swatch-active" : ""}`}
              style={{ backgroundColor: PROJECT_SWATCH_HEX[color] }}
              aria-label={`Set project color ${color}`}
              aria-pressed={entry.color === color}
              onClick={() => pickColor(color)}
            />
          ))}
        </div>
      )}
    </>
  );
}
