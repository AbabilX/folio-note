import { useEffect, useState } from "react";
import * as XLSX from "xlsx";

export const MAX_ROWS = 2000;

interface WorkbookState {
  workbook: XLSX.WorkBook | null;
  error: string | null;
}

export function useWorkbook(bytes: ArrayBuffer | null): WorkbookState {
  const [state, setState] = useState<WorkbookState>({ workbook: null, error: null });

  useEffect(() => {
    if (!bytes) return;
    const timer = setTimeout(() => {
      try {
        const workbook = XLSX.read(bytes, { type: "array", sheetRows: MAX_ROWS, cellHTML: false, cellFormula: false });
        setState({ workbook, error: null });
      } catch (error) {
        setState({ workbook: null, error: String(error) });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [bytes]);

  return state;
}
