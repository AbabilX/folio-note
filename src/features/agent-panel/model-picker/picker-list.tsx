import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon, InformationCircleIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { ModelBrandIcon } from "./model-brand-icon";
import type { PickerRow } from "./picker-rows";
import { LiquidFill } from "../../../components/liquid-fill";

type ValueRow = Extract<PickerRow, { kind: "value" }>;
type AgentRow = Extract<PickerRow, { kind: "agent" }>;

interface PickerListProps {
  rows: PickerRow[];
  active: number;
  submenuRowIndex: number | null;
  listRef: React.RefObject<HTMLDivElement | null>;
  rowRefs: React.RefObject<Record<number, HTMLElement | null>>;
  hover: (index: number) => void;
  chooseValue: (row: ValueRow, index: number) => void;
  chooseAgent: (row: AgentRow) => void;
}

export function PickerList({ rows, active, submenuRowIndex, listRef, rowRefs, hover, chooseValue, chooseAgent }: PickerListProps) {
  useEffect(() => {
    rowRefs.current[active]?.scrollIntoView({ block: "nearest" });
  }, [active, rowRefs]);

  if (rows.length === 0) return <div className="mp-empty" ref={listRef}>No models available</div>;

  return (
    <div className="mp-list" role="menu" aria-label="Models" ref={listRef}>
      {rows.map((row, index) => {
        if (row.kind === "header") {
          return (
            <div key={row.key} className="mp-section-header">
              {index > 0 && <hr className="mp-divider" aria-hidden="true" />}
              <div className="mp-header">{row.name}</div>
            </div>
          );
        }
        if (row.kind === "note") {
          return (
            <div key={row.key} className="mp-note">
              {row.working && <LiquidFill size="xs" label={row.text} />}
              {row.text}
            </div>
          );
        }
        if (row.kind === "agent") {
          return (
            <button
              key={row.key}
              type="button"
              ref={(element) => { rowRefs.current[index] = element; }}
              role="menuitem"
              className={`mp-row${index === active ? " mp-row-on" : ""}`}
              onPointerMove={() => hover(index)}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => chooseAgent(row)}
            >
              <ModelBrandIcon brand={row.brand} size={15} />
              <span className="mp-row-copy">
                <span className="mp-row-label">{row.name}</span>
                {row.note && <span className="mp-row-variant">{row.note}</span>}
              </span>
            </button>
          );
        }
        const submenuOpen = submenuRowIndex === index;
        return (
          <button
            key={row.key}
            type="button"
            ref={(element) => { rowRefs.current[index] = element; }}
            role="menuitemradio"
            aria-checked={row.selected}
            aria-haspopup={row.editable ? "menu" : undefined}
            aria-expanded={row.editable ? submenuOpen : undefined}
            className={`mp-row${index === active ? " mp-row-on" : ""}${row.selected ? " mp-row-selected" : ""}`}
            onPointerMove={() => hover(index)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => chooseValue(row, index)}
          >
            <ModelBrandIcon brand={row.brand} size={15} />
            <span className="mp-row-copy">
              <span className="mp-row-label">{row.name}</span>
              {row.variant && <span className="mp-row-variant">{row.variant}</span>}
              {row.description && (
                <span className="mp-row-info" title={row.description} aria-label={row.description}>
                  <HugeiconsIcon icon={InformationCircleIcon} size={13} strokeWidth={1.7} />
                </span>
              )}
            </span>
            <span className="mp-row-end" aria-hidden="true">
              {row.selected ? (
                <HugeiconsIcon className="mp-tick" icon={Tick02Icon} size={14} strokeWidth={2.1} />
              ) : row.editable ? (
                <HugeiconsIcon className="mp-chevron" icon={ArrowRight01Icon} size={13} strokeWidth={1.9} />
              ) : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}
