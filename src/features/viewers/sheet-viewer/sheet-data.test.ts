import { describe, expect, test } from "bun:test";
import * as XLSX from "xlsx";
import { columnLetter, sheetToGrid } from "./sheet-data";

describe("columnLetter", () => {
  test("follows spreadsheet naming", () => {
    expect(columnLetter(0)).toBe("A");
    expect(columnLetter(25)).toBe("Z");
    expect(columnLetter(26)).toBe("AA");
    expect(columnLetter(27)).toBe("AB");
    expect(columnLetter(701)).toBe("ZZ");
    expect(columnLetter(702)).toBe("AAA");
  });
});

describe("sheetToGrid", () => {
  test("reads cells as text", () => {
    const sheet = XLSX.utils.aoa_to_sheet([["Name", "Age"], ["রহিম", 30]]);
    const grid = sheetToGrid(sheet, 100);
    expect(grid.rows).toEqual([["Name", "Age"], ["রহিম", "30"]]);
    expect(grid.columnCount).toBe(2);
    expect(grid.totalRows).toBe(2);
  });

  test("caps the number of rows", () => {
    const data = Array.from({ length: 50 }, (_, index) => [index]);
    const grid = sheetToGrid(XLSX.utils.aoa_to_sheet(data), 10);
    expect(grid.rows.length).toBe(10);
    expect(grid.totalRows).toBe(50);
  });

  test("uses the full size when the file was read partly", () => {
    const sheet = XLSX.utils.aoa_to_sheet([[1], [2]]);
    sheet["!fullref"] = "A1:C900";
    expect(sheetToGrid(sheet, 10).totalRows).toBe(900);
  });

  test("keeps html in a cell as plain text", () => {
    const sheet = XLSX.utils.aoa_to_sheet([["<img src=x onerror=alert(1)>"]]);
    expect(sheetToGrid(sheet, 10).rows[0][0]).toBe("<img src=x onerror=alert(1)>");
  });

  test("empty sheet", () => {
    const grid = sheetToGrid(XLSX.utils.aoa_to_sheet([]), 10);
    expect(grid.rows).toEqual([]);
    expect(grid.columnCount).toBe(0);
  });
});
