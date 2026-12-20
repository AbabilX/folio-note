import { useEffect, useState } from "react";
import type * as XLSX from "xlsx";
import { readWorkbook } from "./text-decode";

export const MAX_ROWS = 2000;

interface WorkbookState {
  workbook: XLSX.WorkBook | null;
  error: string | null;
}

export function useWorkbook(bytes: ArrayBuffer | null, fileName: string): WorkbookState {
  const [state, setState] = useState<WorkbookState>({ workbook: null, error: null });

  useEffect(() => {
    if (!bytes) return;
    const timer = setTimeout(() => {
      try {
        const workbook = readWorkbook(bytes, fileName, MAX_ROWS);
        setState({ workbook, error: null });
      } catch (error) {
        setState({ workbook: null, error: String(error) });
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [bytes, fileName]);

  return state;
}
