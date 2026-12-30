import { Folder01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { iconFromValue } from "../../features/node-icon/model/parse-icon";
import { NodeIcon } from "../../features/node-icon/node-icon";
import { iconForKind, resolveAttachmentKind } from "../../features/viewers/file-info/file-info";
import type { OpenFolder, OpenItem } from "../open-note";
import { shownTitle } from "./item-shape";
import "../../features/sidebar/sidebar-rows.css";

interface ItemListProps {
  folder: OpenFolder["folder"];
  chosen: number;
  onChoose: (item: number) => void;
}

function rowOf(item: OpenItem) {
  if (item.kind === "page") return { title: item.note.title, icon: item.note.icon, fallback: Note01Icon };
  const kind = resolveAttachmentKind(item.file?.kind ?? "other", item.file?.name ?? item.title);
  return { title: item.title, icon: item.icon, fallback: iconForKind(kind) };
}

export function ItemList({ folder, chosen, onChoose }: ItemListProps) {
  const title = shownTitle(folder.title);
  return (
    <nav className="fv-folder-nav" aria-label={title}>
      <p className="fv-folder-name" title={title}>
        <span className="sb-row-icon">
          <NodeIcon icon={iconFromValue(folder.icon, Folder01Icon)} />
        </span>
        <span className="sb-row-title">{title}</span>
      </p>
      <ul>
        {folder.items.map((item, index) => {
          const row = rowOf(item);
          const name = shownTitle(row.title);
          return (
            <li key={index}>
              <button
                type="button"
                className={`sb-row${index === chosen ? " sb-row-selected" : ""}`}
                aria-current={index === chosen ? "page" : undefined}
                title={name}
                onClick={() => onChoose(index)}
              >
                <span className="sb-row-icon">
                  <NodeIcon icon={iconFromValue(row.icon, row.fallback)} />
                </span>
                <span className="sb-row-title" dir="auto">{name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
