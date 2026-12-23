import { useMemo, useState } from "react";
import type { DatabaseSnapshot, DatabaseViewInfo } from "../../lib/types";
import { useToastStore } from "../../stores/toast-store";
import { localDate } from "../daily-note/model/local-clock";
import { NoMatches } from "./empty-state/no-matches";
import { ErrorBoundary } from "./error-boundary";
import type { Column } from "./model/field-ref";
import { weekStartFor } from "./model/month-grid";
import { newRowValues, type NewRowGroup } from "./model/new-row-values";
import { parseViewConfig, serialiseViewConfig, type ViewConfig } from "./model/view-config";
import { knownTags, viewRows } from "./model/view-rows";
import { openRowBeside } from "./rows/row-actions";
import { useDatabaseStore } from "./store";
import { Toolbar, type ToolbarPanel } from "./toolbar";
import { newFilter } from "./toolbar/model/filter-text";
import type { ViewContext } from "./toolbar/view-commands";
import { VIEWS } from "./views";

interface ActiveViewProps {
  snapshot: DatabaseSnapshot;
  context: ViewContext;
  view: DatabaseViewInfo;
  locked: boolean;
  inline: boolean;
}

export function ActiveView({ snapshot, context, view, locked, inline }: ActiveViewProps) {
  const { databaseId, columns } = context;
  const [query, setQuery] = useState("");
  const [panel, setPanel] = useState<ToolbarPanel | null>(null);
  const [createdRowId, setCreatedRowId] = useState<number | null>(null);
  const today = localDate(new Date());
  const filterContext = useMemo(() => ({ today, weekStart: weekStartFor() }), [today]);
  const config = useMemo(() => parseViewConfig(view.config, columns, view.kind), [view.config, view.kind, columns]);
  const rows = useMemo(() => viewRows(snapshot.rows, config, columns, filterContext, query), [snapshot.rows, config, columns, filterContext, query]);
  const tags = useMemo(() => knownTags(snapshot.rows), [snapshot.rows]);
  const View = VIEWS[view.kind];

  const saveConfig = (next: ViewConfig) => useDatabaseStore.getState().saveViewConfig(databaseId, view.id, serialiseViewConfig(next));

  async function addRow(group?: NewRowGroup): Promise<number | null> {
    const rowId = await useDatabaseStore.getState().addRow(databaseId, newRowValues(config, columns, { today }, group));
    if (rowId === null) return null;
    setQuery("");
    const saved = useDatabaseStore.getState().databases[databaseId]?.snapshot?.rows ?? [];
    const isShown = viewRows(saved, config, columns, filterContext, "").some((row) => row.node.id === rowId);
    if (isShown) setCreatedRowId(rowId);
    else useToastStore.getState().show("Row added. A filter hides it in this view");
    return rowId;
  }

  async function addFromToolbar() {
    const rowId = await addRow();
    if (view.kind === "table" || rowId === null) return;
    const row = useDatabaseStore.getState().databases[databaseId]?.snapshot?.rows.find(({ node }) => node.id === rowId);
    if (row) openRowBeside(row);
  }

  function filterBy(column: Column) {
    saveConfig({ ...config, filters: [...config.filters, newFilter(config.filters, column)] });
    setPanel("filter");
  }

  function showAll() {
    setQuery("");
    if (config.filters.length > 0 && !locked) saveConfig({ ...config, filters: [] });
  }

  return (
    <>
      <Toolbar
        context={context}
        view={view}
        config={config}
        tags={tags}
        locked={locked}
        query={query}
        panel={panel}
        onQuery={setQuery}
        onPanel={setPanel}
        onConfig={saveConfig}
        onNew={() => void addFromToolbar()}
      />
      <ErrorBoundary message="This view could not be shown. Your rows are safe." resetKey={`${view.id}:${view.config}`}>
        <View
          key={view.id}
          databaseId={databaseId}
          view={view}
          config={config}
          columns={columns}
          rows={rows}
          today={today}
          locked={locked}
          inline={inline}
          createdRowId={createdRowId}
          onCreatedShown={() => setCreatedRowId(null)}
          onConfig={saveConfig}
          onNewRow={addRow}
          onFilterBy={filterBy}
        />
      </ErrorBoundary>
      {rows.length === 0 && snapshot.rows.length > 0 && <NoMatches canClear={query !== "" || !locked} onClear={showAll} />}
    </>
  );
}
