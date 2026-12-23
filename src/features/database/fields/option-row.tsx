import { Delete02Icon, DragDropVerticalIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState, type HTMLAttributes } from "react";
import type { FieldOption } from "../../../lib/types";
import { OPTION_COLORS, OPTION_NAME_LIMIT } from "../model/option-edits";
import { NameInput } from "../popup/name-input";
import "../../editor/text-color/text-colors.css";
import "../cells/chips.css";

interface OptionRowProps {
  option: FieldOption;
  dragHandle: HTMLAttributes<HTMLElement>;
  dropTarget: HTMLAttributes<HTMLElement>;
  onChange: (change: Partial<Omit<FieldOption, "id">>) => boolean;
  onRemove: () => void;
}

export function OptionRow({ option, dragHandle, dropTarget, onChange, onRemove }: OptionRowProps) {
  const [picking, setPicking] = useState(false);
  const { name, color } = option;

  return (
    <div className="db-option" {...dropTarget}>
      <div className="db-option-line">
        <span className="db-drag-handle" title="Drag to move" {...dragHandle}>
          <HugeiconsIcon icon={DragDropVerticalIcon} size={14} strokeWidth={1.8} />
        </span>
        <button
          type="button"
          className="db-swatch"
          data-color={color}
          aria-label={`Colour of ${name}: ${color}`}
          title="Change colour"
          aria-expanded={picking}
          onClick={() => setPicking(!picking)}
        />
        <NameInput label={`Name of ${name}`} name={name} limit={OPTION_NAME_LIMIT} onSave={(next) => onChange({ name: next })} />
        <button type="button" className="db-icon-button" aria-label={`Delete ${name}`} title="Delete" onClick={onRemove}>
          <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.7} />
        </button>
      </div>
      {picking && (
        <div className="db-swatches" role="radiogroup" aria-label={`Colour of ${name}`}>
          {OPTION_COLORS.map((choice) => (
            <button
              key={choice}
              type="button"
              role="radio"
              className="db-swatch"
              data-color={choice}
              aria-checked={choice === color}
              aria-label={choice}
              title={choice}
              onClick={() => {
                onChange({ color: choice });
                setPicking(false);
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
