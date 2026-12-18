import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { RefreshIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { PickerRow } from "./picker-rows";

type ValueRow = Extract<PickerRow, { kind: "value" }>;
type AgentRow = Extract<PickerRow, { kind: "agent" }>;

interface PickerListProps {
  rows: PickerRow[];
  active: number;
  canReset: boolean;
  listRef: React.RefObject<HTMLDivElement | null>;
  rowRefs: React.RefObject<Record<number, HTMLElement | null>>;
  hover: (index: number) => void;
  chooseValue: (row: ValueRow) => void;
  chooseAgent: (row: AgentRow) => void;
  edit: (index: number) => void;
  reset: () => void;
}

export function PickerList({ rows, active, canReset, listRef, rowRefs, hover, chooseValue, chooseAgent, edit, reset }: PickerListProps) {
  useEffect(() => {
    rowRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active, rowRefs]);

  if (rows.length === 0) return <div className="mp-empty" ref={listRef}>No models found</div>;

  return (
    <div className="mp-list" role="listbox" ref={listRef}>
      {rows.map((row, index) => {
        if (row.kind === "header") return <div key={row.key} className="mp-header">{row.name}</div>;
        if (row.kind === "note") return <div key={row.key} className="mp-note">{row.text}</div>;
        if (row.kind === "agent") {
          return (
            <div
              key={row.key}
              ref={(element) => { rowRefs.current[index] = element; }}
              role="option"
              aria-selected={false}
              className={`mp-row${index === active ? " mp-row-on" : ""}`}
              onMouseMove={() => index !== active && hover(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => chooseAgent(row)}
            >
              <span className="mp-row-name">{row.name}</span>
              {row.note && <span className="mp-row-variant">{row.note}</span>}
            </div>
          );
        }
        return (
          <div
            key={row.key}
            ref={(element) => { rowRefs.current[index] = element; }}
            role="option"
            aria-selected={row.selected}
            className={`mp-row${index === active ? " mp-row-on" : ""}`}
            onMouseMove={() => index !== active && hover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => chooseValue(row)}
          >
            <span className="mp-row-name">{row.name}</span>
            {row.variant && <span className="mp-row-variant">{row.variant}</span>}
            {row.editable && (
              <span className="mp-row-actions">
                {canReset && (
                  <button
                    type="button"
                    className="mp-icon"
                    title="Reset options"
                    aria-label="Reset options"
                    onClick={(event) => {
                      event.stopPropagation();
                      reset();
                    }}
                  >
                    <HugeiconsIcon icon={RefreshIcon} size={13} strokeWidth={1.8} />
                  </button>
                )}
                <button
                  type="button"
                  className="mp-edit"
                  aria-label={`Edit ${row.name} options`}
                  onClick={(event) => {
                    event.stopPropagation();
                    edit(index);
                  }}
                >
                  Edit
                </button>
              </span>
            )}
            {row.selected && <HugeiconsIcon className="mp-tick" icon={Tick02Icon} size={14} strokeWidth={2} />}
          </div>
        );
      })}
    </div>
  );
}
