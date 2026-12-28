import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import type { Editor } from "@tiptap/react";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import type { TreeNode } from "../../../lib/types";
import { useIsDatabase } from "../../database/store/use-is-database";
import { useShareStore } from "../../share";
import { isTemplate, useTemplatesStore } from "../../templates";
import { runAction } from "../actions/run-action";
import { MenuFooter } from "../footer/menu-footer";
import { filterMenu, menuItems, pickable, type MenuEntry, type MenuVariant } from "../model/menu-items";
import { MenuFrame, type MenuPoint } from "./menu-frame";
import { MENU_ICONS } from "./menu-icons";
import { MenuLine, MenuRow } from "./menu-row";
import { MENU_SHORTCUT_IDS } from "../model/menu-shortcut-ids";
import { menuKeyHandler } from "./use-menu-keys";

interface PageMenuProps {
  node: TreeNode;
  at: MenuPoint;
  onClose: () => void;
  onRename?: () => void;
  editor?: Editor;
  variant?: MenuVariant;
  extra?: ReactNode;
}

const HEADINGS = { page: "Page", folder: "Folder", file: "File" };

export function PageMenu({ node, at, onClose, onRename, editor, variant = "row", extra }: PageMenuProps) {
  const [query, setQuery] = useState("");
  const [submenu, setSubmenu] = useState<MenuEntry | null>(null);
  const [active, setActive] = useState(-1);
  const template = useTemplatesStore((state) => isTemplate(state.templates, node.id));
  const database = useIsDatabase(node.id);
  const canShare = useShareStore((state) => state.available);
  const lines = useMemo(
    () => submenu?.children ?? filterMenu(menuItems({ ...node, template, database, canShare }, variant), query),
    [submenu, node, template, database, canShare, variant, query],
  );
  useEffect(() => {
    void useTemplatesStore.getState().load();
  }, []);
  const entries = pickable(lines);

  function choose(entry: MenuEntry) {
    if (entry.children) {
      setSubmenu(entry);
      setQuery("");
      setActive(0);
      return;
    }
    onClose();
    runAction(entry.action, node, { renameInRow: onRename, editor });
  }

  function back() {
    if (!submenu) return false;
    setSubmenu(null);
    setActive(-1);
    return true;
  }

  const onKeyDown = menuKeyHandler({ entries, active, setActive, choose, back, query });

  return (
    <MenuFrame at={at} onClose={onClose}>
      <input
        className="pm-search"
        autoFocus
        spellCheck={false}
        placeholder="Search actions…"
        value={query}
        onChange={(event) => {
          setSubmenu(null);
          setQuery(event.target.value);
          setActive(0);
        }}
        onKeyDown={onKeyDown}
      />
      {submenu ? (
        <button className="pm-heading pm-back" onClick={back}>
          <HugeiconsIcon icon={ArrowLeft01Icon} size={13} strokeWidth={1.8} />
          {submenu.label}
        </button>
      ) : (
        <div className="pm-heading">{HEADINGS[node.kind]}</div>
      )}
      <div className="pm-list">
        {!submenu && !query && extra}
        {entries.length === 0 && <p className="pm-empty">No actions match “{query.trim()}”</p>}
        {lines.map((line, index) =>
          line === "line" ? (
            <MenuLine key={`line-${index}`} />
          ) : (
            <MenuRow
              key={`${line.action}-${line.label}`}
              icon={MENU_ICONS[line.action]}
              label={line.label}
              shortcut={line.shortcut}
              shortcutId={MENU_SHORTCUT_IDS[line.action]}
              danger={line.danger}
              checked={line.checked}
              submenu={Boolean(line.children)}
              active={entries.indexOf(line) === active}
              onHover={() => setActive(entries.indexOf(line))}
              onPick={() => choose(line)}
            />
          ),
        )}
      </div>
      <MenuLine />
      <MenuFooter node={node} />
    </MenuFrame>
  );
}
