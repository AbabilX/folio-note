import { Add01Icon, ArrowUpDownIcon, FilterHorizontalIcon, SlidersHorizontalIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { DatabaseViewInfo } from "../../../lib/types";
import type { ViewConfig } from "../model/view-config";
import { ActiveRules } from "./active-rules";
import { FilterPanel } from "./filter-panel";
import { PropertiesPanel } from "./properties-panel";
import { SearchBox } from "./search-box";
import { SortPanel } from "./sort-panel";
import { ToolButton } from "./tool-button";
import type { ViewContext } from "./view-commands";
import { ViewTabs } from "./view-tabs";
import "./toolbar.css";

export type ToolbarPanel = "filter" | "sort" | "properties";

interface ToolbarProps {
  context: ViewContext;
  view: DatabaseViewInfo;
  config: ViewConfig;
  tags: string[];
  locked: boolean;
  query: string;
  panel: ToolbarPanel | null;
  onQuery: (query: string) => void;
  onPanel: (panel: ToolbarPanel | null) => void;
  onConfig: (config: ViewConfig) => void;
  onNew: () => void;
}

export function Toolbar({ context, view, config, tags, locked, query, panel, onQuery, onPanel, onConfig, onNew }: ToolbarProps) {
  const { databaseId, columns } = context;
  const close = () => onPanel(null);
  const toolFor = (name: ToolbarPanel) => ({ open: panel === name, onToggle: () => onPanel(panel === name ? null : name) });

  return (
    <div className="db-toolbar">
      <div className="db-toolbar-line">
        <ViewTabs context={context} active={view} locked={locked} />
        <div className="db-tools">
          <SearchBox key={view.id} query={query} onQuery={onQuery} />
          {!locked && (
            <>
              <ToolButton icon={FilterHorizontalIcon} label="Filter" count={config.filters.length} {...toolFor("filter")}>
                <FilterPanel config={config} columns={columns} tags={tags} onConfig={onConfig} onClose={close} />
              </ToolButton>
              <ToolButton icon={ArrowUpDownIcon} label="Sort" count={config.sorts.length} {...toolFor("sort")}>
                <SortPanel config={config} columns={columns} onConfig={onConfig} onClose={close} />
              </ToolButton>
              <ToolButton icon={SlidersHorizontalIcon} label="Properties" {...toolFor("properties")}>
                <PropertiesPanel databaseId={databaseId} viewKind={view.kind} config={config} columns={columns} onConfig={onConfig} onClose={close} />
              </ToolButton>
            </>
          )}
          <button type="button" className="db-button db-button-primary" aria-label="New row" title="New row" onClick={onNew}>
            <HugeiconsIcon icon={Add01Icon} size={15} strokeWidth={2} aria-hidden="true" />
            <span className="db-fold">New</span>
          </button>
        </div>
      </div>
      <ActiveRules config={config} columns={columns} locked={locked} onConfig={onConfig} onEditFilters={() => onPanel("filter")} />
    </div>
  );
}
