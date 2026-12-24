import { Add01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { DatabaseViewInfo } from "../../../lib/types";
import { scrollLeftToShow } from "./model/tab-scroll";
import { useDragReorder } from "../drag-reorder/use-drag-reorder";
import { VIEW_KINDS } from "../model/view-kinds";
import { DatabasePopup } from "../popup";
import { MenuButton } from "../popup/menu-button";
import { useDatabaseStore } from "../store";
import { addNewView, type ViewContext } from "./view-commands";
import { VIEW_ICONS } from "./view-kind-icon";
import { ViewTabMenu } from "./view-tab-menu";

interface ViewTabsProps {
  context: ViewContext;
  active: DatabaseViewInfo;
  locked: boolean;
}

export function ViewTabs({ context, active, locked }: ViewTabsProps) {
  const { databaseId, views, onSelect } = context;
  const [menu, setMenu] = useState<"add" | "view" | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const drag = useDragReorder({
    axis: "x",
    disabled: locked,
    onMove: (from, to) => void useDatabaseStore.getState().moveView(databaseId, views[from].id, to),
  });

  useEffect(() => {
    const strip = listRef.current;
    const tab = strip?.querySelector<HTMLElement>("[aria-selected='true']");
    if (!strip || !tab) return;
    const left = tab.getBoundingClientRect().left - strip.getBoundingClientRect().left + strip.scrollLeft;
    strip.scrollLeft = scrollLeftToShow({ left, width: tab.offsetWidth }, { scrollLeft: strip.scrollLeft, width: strip.clientWidth });
  }, [active.id]);

  function press(view: DatabaseViewInfo) {
    if (view.id !== active.id) {
      setMenu(null);
      onSelect(view.id);
    } else if (!locked) setMenu(menu === "view" ? null : "view");
  }

  function walk(event: KeyboardEvent<HTMLDivElement>) {
    const steps: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1 };
    const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLElement>("[role='tab']"));
    const next = tabs[tabs.indexOf(event.target as HTMLElement) + (steps[event.key] ?? 0)];
    if (!(event.key in steps) || !next) return;
    event.preventDefault();
    next.focus();
  }

  return (
    <div className="db-tabs">
      <div ref={listRef} className="db-tab-list" role="tablist" aria-label="Views" onKeyDown={walk}>
        {views.map((view, index) => {
          const isActive = view.id === active.id;
          return (
            <div key={view.id} className="db-tab-place" role="presentation" {...drag.targetProps(index, views.length)}>
              <button
                type="button"
                role="tab"
                className={`db-tab${isActive ? " db-tab-active" : ""}`}
                aria-selected={isActive}
                aria-haspopup={isActive && !locked ? "dialog" : undefined}
                title={view.name}
                onClick={() => press(view)}
                {...drag.handleProps(index)}
              >
                <HugeiconsIcon icon={VIEW_ICONS[view.kind]} size={15} strokeWidth={1.7} aria-hidden="true" />
                <span className="db-tab-name">{view.name}</span>
              </button>
              {isActive && menu === "view" && <ViewTabMenu view={view} context={context} onClose={() => setMenu(null)} />}
            </div>
          );
        })}
      </div>
      {!locked && (
        <div className="db-tool">
          <button type="button" className="db-icon-button" aria-label="Add a view" title="Add a view" aria-haspopup="dialog" onClick={() => setMenu(menu === "add" ? null : "add")}>
            <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={1.7} />
          </button>
          {menu === "add" && (
            <DatabasePopup label="New view" width={190} onClose={() => setMenu(null)}>
              <div className="pm-heading">New view</div>
              {VIEW_KINDS.map(({ kind, label }) => (
                <MenuButton
                  key={kind}
                  icon={VIEW_ICONS[kind]}
                  label={label}
                  onPick={() => {
                    setMenu(null);
                    void addNewView(kind, context);
                  }}
                />
              ))}
            </DatabasePopup>
          )}
        </div>
      )}
    </div>
  );
}
