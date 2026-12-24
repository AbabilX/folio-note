import { useTreeStore } from "../../../stores/tree-store";
import { DatabaseView } from "../../database";
import { useDatabaseIdsStore } from "../../database/store";
import { DatabaseHeading } from "./database-heading";
import { isInsideDatabase, useDatabaseNode } from "./database-node";
import type { DatabaseBlock } from "./database-paragraphs";
import { DATABASE_GONE } from "./open-database";

interface InlineDatabaseProps {
  block: DatabaseBlock;
  pageId: number;
  onView: (viewId: number) => void;
}

export function InlineDatabase({ block: { databaseId, viewId, title }, pageId, onView }: InlineDatabaseProps) {
  const isGone = useDatabaseIdsStore((state) => state.isLoaded && !state.ids.has(databaseId));
  const isAroundThisPage = useTreeStore((state) => isInsideDatabase(state.nodes, pageId, databaseId));
  const node = useDatabaseNode(databaseId);
  if (isGone) return <p className="database-card database-card-gone">{DATABASE_GONE}</p>;

  const heading = <DatabaseHeading databaseId={databaseId} node={node} title={title} />;
  if (isAroundThisPage) return <div className="database-card">{heading}</div>;
  return (
    <>
      {heading}
      <DatabaseView databaseId={databaseId} inline viewId={viewId} onView={onView} />
    </>
  );
}
