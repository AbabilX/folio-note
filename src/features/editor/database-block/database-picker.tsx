import type { Editor } from "@tiptap/react";
import { useState, type CSSProperties } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { ChoicePicker } from "../../database/cells/editors/choice-picker";
import { useDatabaseIdsStore } from "../../database/store";
import { TreeNodeIcon } from "../../sidebar/tree-row/tree-node-icon";
import { useDatabasePickerStore } from "./database-picker-store";
import { insertDatabaseBlock } from "./insert-database-block";
import { linkableDatabases } from "./linkable-databases";

function caretBox(editor: Editor): CSSProperties {
  const { left, top, bottom } = editor.view.coordsAtPos(editor.state.selection.from);
  return { position: "fixed", left, top, width: 0, height: bottom - top, pointerEvents: "none" };
}

function OpenPicker({ editor, pageId }: { editor: Editor; pageId: number }) {
  const [place] = useState(() => caretBox(editor));
  const nodes = useTreeStore((state) => state.nodes);
  const databaseIds = useDatabaseIdsStore((state) => state.ids);
  const { close } = useDatabasePickerStore.getState();
  const databases = linkableDatabases(nodes, databaseIds, pageId);
  const choices = databases.map((node) => ({
    key: String(node.id),
    label: node.title || "Untitled",
    chip: (
      <>
        <TreeNodeIcon node={node} size={16} emojiClassName="" />
        <span className="db-text">{node.title || "Untitled"}</span>
      </>
    ),
  }));

  function pick(key: string) {
    const chosen = databases.find((node) => String(node.id) === key);
    if (chosen && editor.isEditable) insertDatabaseBlock(editor, chosen.id, chosen.title);
  }

  function finish() {
    close();
    editor.commands.focus();
  }

  return (
    <div style={place}>
      <ChoicePicker label="Linked database" choices={choices} chosen={[]} draft={null} onToggle={pick} onDone={finish} />
    </div>
  );
}

export function DatabasePicker({ editor, pageId }: { editor: Editor; pageId: number }) {
  const isOpen = useDatabasePickerStore((state) => state.editor === editor);
  return isOpen ? <OpenPicker editor={editor} pageId={pageId} /> : null;
}
