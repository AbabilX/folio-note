import { useMemo, useState } from "react";
import type { DatabaseRow } from "../../../lib/types";
import { calculate, calculationsFor, type CalculationKind } from "../model/calculations";
import type { Column, FieldRef } from "../model/field-ref";
import type { ViewConfig } from "../model/view-config";
import { DatabasePopup } from "../popup";
import { CALCULATION_LABELS, calculationText } from "./model/calculation-text";

interface TableFooterProps {
  columns: Column[];
  rows: DatabaseRow[];
  calculations: ViewConfig["calculations"];
  locked: boolean;
  onCalculations: (calculations: ViewConfig["calculations"]) => void;
}

function footerResults(columns: Column[], rows: DatabaseRow[], calculations: ViewConfig["calculations"]): Map<FieldRef, string> {
  const results = new Map<FieldRef, string>();
  for (const column of columns) {
    const kind = calculations[column.ref];
    if (kind) results.set(column.ref, calculationText(kind, calculate(kind, rows, column)));
  }
  return results;
}

export function TableFooter({ columns, rows, calculations, locked, onCalculations }: TableFooterProps) {
  const [openRef, setOpenRef] = useState<FieldRef | null>(null);

  const results = useMemo(() => footerResults(columns, rows, calculations), [columns, rows, calculations]);

  function pick(ref: FieldRef, kind: CalculationKind | null) {
    const { [ref]: _old, ...others } = calculations;
    onCalculations(kind ? { ...others, [ref]: kind } : others);
    setOpenRef(null);
  }

  return (
    <div className="db-row db-foot" role="row">
      {columns.map((column) => {
        const { ref, label } = column;
        const kind = calculations[ref];
        return (
          <div key={ref} className="db-cell db-foot-cell" role="gridcell">
            <button
              type="button"
              className={`db-foot-button${kind ? " db-foot-button-used" : ""}`}
              disabled={locked}
              aria-label={kind ? `${label}: ${CALCULATION_LABELS[kind]} ${results.get(ref)}` : `Calculate ${label}`}
              aria-expanded={openRef === ref}
              onClick={() => setOpenRef(openRef === ref ? null : ref)}
            >
              <span className="db-foot-name">{kind ? CALCULATION_LABELS[kind] : locked ? "" : "Calculate"}</span>
              {kind && <span className="db-foot-value">{results.get(ref)}</span>}
            </button>
            {openRef === ref && (
              <DatabasePopup label={`Calculate ${label}`} width={190} onClose={() => setOpenRef(null)}>
                {[null, ...calculationsFor(column.kind)].map((choice) => (
                  <button key={choice ?? "none"} type="button" className="pm-row" aria-pressed={choice === (kind ?? null)} onClick={() => pick(ref, choice)}>
                    <span className="pm-row-label">{choice ? CALCULATION_LABELS[choice] : "None"}</span>
                  </button>
                ))}
              </DatabasePopup>
            )}
          </div>
        );
      })}
      <div className="db-cell" role="presentation" />
    </div>
  );
}
