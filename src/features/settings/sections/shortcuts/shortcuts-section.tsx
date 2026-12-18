import { useState } from "react";
import { SHORTCUT_GROUPS } from "../../../../lib/shortcuts/actions";
import { effectiveBindings } from "../../../../lib/shortcuts/bindings";
import { filterActions } from "../../../../lib/shortcuts/filter-actions";
import { IS_MAC } from "../../../../lib/shortcuts/platform";
import { useShortcutsStore } from "../../../../stores/shortcuts-store";
import { Group } from "../../rows/group";
import { ShortcutRow } from "./shortcut-row";
import { useShortcutEditor } from "./use-shortcut-editor";
import "./shortcuts.css";

export function ShortcutsSection() {
  const [query, setQuery] = useState("");
  const overrides = useShortcutsStore((state) => state.overrides);
  const resetOne = useShortcutsStore((state) => state.resetOne);
  const resetAll = useShortcutsStore((state) => state.resetAll);
  const editor = useShortcutEditor();
  const bindings = effectiveBindings(overrides);
  const matches = filterActions(query, bindings, IS_MAC);

  return (
    <>
      <input
        className="st-search sc-search"
        placeholder="Search shortcuts"
        spellCheck={false}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      {matches.length === 0 && <p className="sc-empty">No shortcuts match “{query.trim()}”.</p>}
      {SHORTCUT_GROUPS.map((group) => {
        const actions = matches.filter((action) => action.group === group);
        if (actions.length === 0) return null;
        return (
          <Group key={group} title={group}>
            {actions.map((action) => (
              <ShortcutRow
                key={action.id}
                action={action}
                combo={bindings[action.id]}
                changed={action.id in overrides}
                editing={editor.editingId === action.id}
                notice={editor.notice?.id === action.id ? editor.notice : null}
                onStart={() => editor.start(action.id)}
                onCancel={editor.cancel}
                onReset={() => resetOne(action.id)}
                onReplace={editor.replace}
              />
            ))}
          </Group>
        );
      })}
      <p className="st-group-note">Alt-click a sidebar item to open it in the side pane. Type / in a page for the block menu.</p>
      <div className="sc-footer">
        <button className="st-button" disabled={Object.keys(overrides).length === 0} onClick={resetAll}>
          Reset all to defaults
        </button>
      </div>
    </>
  );
}
