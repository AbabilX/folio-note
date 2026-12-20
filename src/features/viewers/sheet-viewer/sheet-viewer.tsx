import { useMemo, useState } from "react";
import type { Attachment } from "../../../lib/types";
import { useFileBytes } from "../file-info/use-file-bytes";
import { ViewerStatus } from "../file-info/viewer-status";
import { sheetToGrid } from "./sheet-data";
import { SheetGrid } from "./sheet-grid";
import { SheetTabs } from "./sheet-tabs";
import { MAX_ROWS, useWorkbook } from "./use-workbook";

export function SheetViewer({ attachment }: { attachment: Attachment }) {
  const file = useFileBytes(attachment);
  const { workbook, error } = useWorkbook(file.bytes, attachment.name);
  const [picked, setPicked] = useState<string | null>(null);

  const activeName = picked ?? workbook?.SheetNames[0] ?? null;
  const grid = useMemo(() => {
    const sheet = activeName ? workbook?.Sheets[activeName] : undefined;
    return sheet ? sheetToGrid(sheet, MAX_ROWS) : null;
  }, [workbook, activeName]);

  const failure = file.error ?? error;
  if (failure) return <ViewerStatus text={`This spreadsheet could not be opened. ${failure}`} isError />;
  if (!workbook || !grid || !activeName) return <ViewerStatus text="Opening spreadsheet…" loading />;

  const cut = grid.totalRows > grid.rows.length;

  return (
    <div className="vw-sheet">
      <SheetGrid grid={grid} />
      {cut && (
        <p className="vw-sheet-note">
          Showing the first {grid.rows.length.toLocaleString()} of {grid.totalRows.toLocaleString()} rows.
        </p>
      )}
      <SheetTabs names={workbook.SheetNames} active={activeName} onPick={setPicked} />
    </div>
  );
}
