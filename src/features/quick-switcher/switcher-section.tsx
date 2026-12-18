import { DialogList, DialogRow } from "../../components/center-dialog";
import { SnippetLine } from "../page-search";
import { NodeIcon } from "../sidebar/icons";
import { rowIcon } from "../sidebar/tree-row/row-icon";
import type { SwitcherItem } from "./model/switcher-item";

interface SwitcherSectionProps {
  heading: string;
  items: SwitcherItem[];
  firstIndex: number;
  activeIndex: number;
  onChoose: (item: SwitcherItem) => void;
}

export function SwitcherSection({ heading, items, firstIndex, activeIndex, onChoose }: SwitcherSectionProps) {
  if (items.length === 0) return null;
  return (
    <>
      <div className="cd-section">{heading}</div>
      <DialogList>
        {items.map((item, index) => (
          <DialogRow
            key={item.node.id}
            icon={<NodeIcon icon={rowIcon(item.node, false)} />}
            title={item.node.title || "Untitled"}
            subtitle={item.snippet && <SnippetLine snippet={item.snippet} />}
            trailing={item.path && <span className="qs-path">{item.path}</span>}
            selected={firstIndex + index === activeIndex}
            onSelect={() => onChoose(item)}
          />
        ))}
      </DialogList>
    </>
  );
}
