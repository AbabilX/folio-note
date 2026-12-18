import type { ReactNode } from "react";
import type { PaneName } from "../model/drop-plan";
import { tabKey, type TabList } from "../model/pane-tabs";
import { PaneTab } from "./pane-tab";
import { endTabDrag, startTabDrag } from "./tab-drag";
import { useTabDrop } from "./use-tab-drop";
import "./pane-tabs.css";

interface PaneTabsProps {
  pane: PaneName;
  list: TabList;
  label: string;
  onActivate: (key: string) => void;
  onClose: (key: string) => void;
  children?: ReactNode;
}

export function PaneTabs({ pane, list, label, onActivate, onClose, children }: PaneTabsProps) {
  const tabDrop = useTabDrop(pane, list.tabs.length);

  return (
    <header className="sv-tabs" {...tabDrop.barProps}>
      <div className="sv-tabs-list" role="tablist" aria-label={label}>
        {list.tabs.map((tab, index) => {
          const key = tabKey(tab);
          return (
            <PaneTab
              key={key}
              tab={tab}
              active={key === list.activeKey}
              dropTarget={tabDrop.overIndex === index}
              onActivate={() => onActivate(key)}
              onClose={() => onClose(key)}
              onDragStart={(event) => startTabDrag(event, { pane, key })}
              onDragEnd={endTabDrag}
              {...tabDrop.targetProps(index)}
            />
          );
        })}
      </div>
      {children}
    </header>
  );
}
