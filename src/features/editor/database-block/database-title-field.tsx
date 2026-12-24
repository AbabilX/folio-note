import { useState, type KeyboardEvent } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { shownTitle } from "../page-title/blank-title";
import { titleToSave } from "./title-to-save";

export function DatabaseTitleField({ node }: { node: TreeNode }) {
  const [typed, setTyped] = useState<string | null>(null);
  const value = typed ?? shownTitle(node.title);

  function save() {
    const title = typed === null ? null : titleToSave(typed, node.title);
    setTyped(null);
    if (title) void useTreeStore.getState().rename(node.id, title, node.icon);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") event.currentTarget.blur();
    if (event.key === "Escape") setTyped(null);
  }

  return (
    <span className="database-title-field" data-value={value || "Untitled"}>
      <input
        value={value}
        placeholder="Untitled"
        aria-label="Database title"
        dir="auto"
        size={1}
        onChange={(event) => setTyped(event.target.value)}
        onBlur={save}
        onKeyDown={onKeyDown}
      />
    </span>
  );
}
