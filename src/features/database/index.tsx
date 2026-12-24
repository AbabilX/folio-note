import { useEffect } from "react";
import { LiquidFill } from "../../components/liquid-fill";
import { DatabaseBody } from "./database-body";
import { ErrorBoundary } from "./error-boundary";
import { useDatabaseStore } from "./store";
import { useRowPageChanges } from "./store/use-row-page-changes";
import { handleUndoKeys } from "./undo-keys";
import "./controls.css";
import "./database-view.css";

interface DatabaseViewProps {
  databaseId: number;
  locked?: boolean;
  inline?: boolean;
  viewId?: number | null;
  onView?: (viewId: number) => void;
}

function DatabaseLoader({ databaseId, locked = false, inline = false, viewId, onView }: DatabaseViewProps) {
  const state = useDatabaseStore((store) => store.databases[databaseId]);
  const { open, close } = useDatabaseStore.getState();
  useRowPageChanges(databaseId);

  useEffect(() => {
    open(databaseId);
    return () => close(databaseId);
  }, [databaseId, open, close]);

  if (state?.snapshot) {
    const isLocked = locked || state.snapshot.node.locked;
    return <DatabaseBody databaseId={databaseId} snapshot={state.snapshot} locked={isLocked} inline={inline} viewId={viewId} onView={onView} />;
  }
  if (state?.error) {
    return (
      <div className="db-note" role="alert">
        <p>This database could not be opened.</p>
        <button type="button" className="db-button" onClick={() => useDatabaseStore.getState().reloadOpen()}>
          Try again
        </button>
      </div>
    );
  }
  return (
    <div className="db-loading">
      <LiquidFill size="sm" label="Opening database" />
    </div>
  );
}

export function DatabaseView(props: DatabaseViewProps) {
  return (
    <section
      className={`db${props.inline ? " db-inline" : ""}`}
      aria-label="Database"
      tabIndex={-1}
      onKeyDownCapture={(event) => handleUndoKeys(event, props.databaseId)}
    >
      <ErrorBoundary message="This database could not be shown. Your rows are safe." resetKey={String(props.databaseId)}>
        <DatabaseLoader key={props.databaseId} {...props} />
      </ErrorBoundary>
    </section>
  );
}
