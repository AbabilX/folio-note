import { columnLetter, type SheetGrid as Grid } from "./sheet-data";

const MAX_COLUMNS = 200;

export function SheetGrid({ grid }: { grid: Grid }) {
  const columnCount = Math.min(grid.columnCount, MAX_COLUMNS);
  const columns = Array.from({ length: columnCount }, (_, index) => index);

  if (grid.rows.length === 0) return <div className="vw-status">This sheet is empty.</div>;

  return (
    <div className="vw-grid-scroll">
      <table className="vw-grid">
        <thead>
          <tr>
            <th className="vw-grid-corner" />
            {columns.map((column) => (
              <th key={column}>{columnLetter(column)}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grid.rows.map((row, rowIndex) => (
            <tr key={rowIndex}>
              <th>{rowIndex + 1}</th>
              {columns.map((column) => (
                <td key={column}>{row[column] ?? ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
