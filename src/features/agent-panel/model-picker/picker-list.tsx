import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Key01Icon, RefreshIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { PickerRow } from "./picker-rows";

type ModelRow = Extract<PickerRow, { kind: "model" }>;

interface PickerListProps {
  rows: PickerRow[];
  active: number;
  listRef: React.RefObject<HTMLDivElement | null>;
  rowRefs: React.RefObject<Record<number, HTMLElement | null>>;
  hover: (index: number) => void;
  choose: (row: ModelRow) => void;
  edit: (index: number) => void;
  reset: (row: ModelRow) => void;
}

export function PickerList({ rows, active, listRef, rowRefs, hover, choose, edit, reset }: PickerListProps) {
  useEffect(() => {
    rowRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active, rowRefs]);

  if (rows.length === 0) return <div className="mp-empty" ref={listRef}>No models found</div>;

  return (
    <div className="mp-list" role="listbox" ref={listRef}>
      {rows.map((row, index) => {
        if (row.kind === "header") return <div key={row.key} className="mp-header">{row.name}</div>;
        if (row.kind === "note") return <div key={row.key} className="mp-note">{row.text}</div>;
        if (row.kind === "keys") {
          return (
            <div key={row.key} className="mp-note mp-keys">
              <HugeiconsIcon icon={Key01Icon} size={13} strokeWidth={1.7} />
              {row.text}
            </div>
          );
        }
        return (
          <div
            key={row.key}
            ref={(element) => {
              rowRefs.current[index] = element;
            }}
            role="option"
            aria-selected={row.selected}
            className={`mp-row${index === active ? " mp-row-on" : ""}`}
            onMouseMove={() => index !== active && hover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(row)}
          >
            <span className="mp-row-name">{row.name}</span>
            {row.variant && <span className="mp-row-variant">{row.variant}</span>}
            {row.editable && (
              <span className="mp-row-actions">
                <button
                  className="mp-icon"
                  title="Reset to defaults"
                  aria-label="Reset to defaults"
                  onClick={(event) => {
                    event.stopPropagation();
                    reset(row);
                  }}
                >
                  <HugeiconsIcon icon={RefreshIcon} size={13} strokeWidth={1.8} />
                </button>
                <button
                  className="mp-edit"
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
