import { useMemo, useState } from "react";
import type { DatabaseSnapshot } from "../../lib/types";
import { ActiveView } from "./active-view";
import { isUntouched } from "./empty-state/is-untouched";
import { QuickStartPanel } from "./empty-state/quick-start-panel";
import { listColumns } from "./model/field-ref";
import { useDatabaseStore } from "./store";
import { lastViewOf, rememberView } from "./store/last-view";
import { addNewView, type ViewContext } from "./toolbar/view-commands";

interface DatabaseBodyProps {
  databaseId: number;
  snapshot: DatabaseSnapshot;
  locked: boolean;
  inline: boolean;
}

export function DatabaseBody({ databaseId, snapshot, locked, inline }: DatabaseBodyProps) {
  const [viewId, setViewId] = useState(() => lastViewOf(databaseId));
  const [isStarting, setIsStarting] = useState(false);
  const columns = useMemo(() => listColumns(snapshot.fields), [snapshot.fields]);
  const views = useMemo(() => [...snapshot.views].sort((left, right) => left.position - right.position), [snapshot.views]);
  const view = views.find((one) => one.id === viewId) ?? views[0];

  function select(id: number) {
    setViewId(id);
    rememberView(databaseId, id);
  }

  const context: ViewContext = { databaseId, views, columns, store: useDatabaseStore.getState(), onSelect: select };

  if (!view) {
    return (
      <div className="db-note">
        <p>This database has no view.</p>
        {!locked && (
          <button type="button" className="db-button" onClick={() => void addNewView("table", context)}>
            Add a table
          </button>
        )}
      </div>
    );
  }
  if (isStarting || (!locked && isUntouched(snapshot))) {
    return <QuickStartPanel databaseId={databaseId} firstViewId={view.id} onWorking={setIsStarting} />;
  }
  return <ActiveView snapshot={snapshot} context={context} view={view} locked={locked} inline={inline} />;
}
