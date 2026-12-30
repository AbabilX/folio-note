import { File01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { iconFromValue, NodeIcon } from "../node-icon";
import type { ItemToSave } from "./model/open-api";

const iconOf = (item: ItemToSave) => (item.kind === "page" ? iconFromValue(item.page.icon, Note01Icon) : iconFromValue(item.icon, File01Icon));

/** What a shared folder holds, before it is saved. */
export function SharedItems({ items }: { items: ItemToSave[] }) {
  return (
    <ul className="share-items" aria-label="In this folder">
      {items.map((item, index) => (
        <li className="share-item" key={index}>
          <NodeIcon icon={iconOf(item)} size={15} />
          <span className="share-item-title">{item.title || "Untitled"}</span>
        </li>
      ))}
    </ul>
  );
}
