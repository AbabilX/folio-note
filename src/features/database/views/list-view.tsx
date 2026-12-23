import { useRef } from "react";
import { addAndOpen } from "./shared/add-and-open";
import { MoreButton } from "./shared/more-button";
import { NewButton } from "./shared/new-button";
import { PageCard } from "./shared/page-card";
import { usePagedRows } from "./shared/use-paged-rows";
import { useRowMenu } from "./shared/use-row-menu";
import { useShowCreated } from "./shared/use-show-created";
import type { DatabaseViewProps } from "./view-props";
import "./gallery/gallery.css";
import "./list/list.css";

export function ListView(props: DatabaseViewProps) {
  const { databaseId, config, columns, rows, createdRowId, onCreatedShown } = props;
  const listRef = useRef<HTMLDivElement>(null);
  const { shown, hiddenCount, showMore } = usePagedRows(rows, 100, createdRowId);
  const { openMenu, rowMenu } = useRowMenu(databaseId, rows);
  useShowCreated(listRef, createdRowId, onCreatedShown);

  return (
    <div className="db-list-view">
      <div ref={listRef} className="db-list">
        {shown.map((row) => (
          <PageCard key={row.node.id} className="db-list-row" row={row} columns={columns} config={config} onMenu={openMenu} />
        ))}
      </div>
      <MoreButton count={hiddenCount} onMore={showMore} />
      <NewButton onClick={() => void addAndOpen(props)} />
      {rowMenu}
    </div>
  );
}
