import { useRef } from "react";
import { Cover } from "./gallery/cover";
import { SizePicker } from "./gallery/size-picker";
import { addAndOpen } from "./shared/add-and-open";
import { MoreButton } from "./shared/more-button";
import { NewButton } from "./shared/new-button";
import { PageCard } from "./shared/page-card";
import { usePagedRows } from "./shared/use-paged-rows";
import { useRowMenu } from "./shared/use-row-menu";
import { useShowCreated } from "./shared/use-show-created";
import type { DatabaseViewProps } from "./view-props";
import "./gallery/gallery.css";

export function GalleryView(props: DatabaseViewProps) {
  const { databaseId, config, columns, rows, locked, createdRowId, onCreatedShown, onConfig } = props;
  const gridRef = useRef<HTMLDivElement>(null);
  const { shown, hiddenCount, showMore } = usePagedRows(rows, 60, createdRowId);
  const { openMenu, rowMenu } = useRowMenu(databaseId, rows);
  useShowCreated(gridRef, createdRowId, onCreatedShown);

  return (
    <div className="db-gallery-view">
      <SizePicker size={config.cardSize} locked={locked} onSize={(cardSize) => onConfig({ ...config, cardSize })} />
      <div ref={gridRef} className="db-gallery" data-size={config.cardSize}>
        {shown.map((row) => (
          <PageCard key={row.node.id} row={row} columns={columns} config={config} onMenu={openMenu} cover={<Cover row={row} />} />
        ))}
      </div>
      <MoreButton count={hiddenCount} onMore={showMore} />
      <NewButton onClick={() => void addAndOpen(props)} />
      {rowMenu}
    </div>
  );
}
