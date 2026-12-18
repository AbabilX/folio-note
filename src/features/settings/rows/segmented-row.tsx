import { Row } from "./row";

export interface Option<Value extends string> {
  value: Value;
  label: string;
}

interface SegmentedRowProps<Value extends string> {
  label: string;
  description?: string;
  value: Value;
  options: Option<Value>[];
  onChange: (value: Value) => void;
}

export function SegmentedRow<Value extends string>({ label, description, value, options, onChange }: SegmentedRowProps<Value>) {
  return (
    <Row label={label} description={description}>
      <div className="st-segmented" role="radiogroup" aria-label={label}>
        {options.map((option) => (
          <button
            key={option.value}
            role="radio"
            aria-checked={option.value === value}
            className={`st-segment${option.value === value ? " st-segment-on" : ""}`}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </Row>
  );
}
