import { Row } from "./row";

interface SwitchRowProps {
  label: string;
  description?: string;
  checked: boolean;
  disabled?: boolean;
  onChange: (checked: boolean) => void;
}

export function SwitchRow({ label, description, checked, disabled, onChange }: SwitchRowProps) {
  return (
    <Row label={label} description={description} disabled={disabled}>
      <button
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        className={`st-switch${checked ? " st-switch-on" : ""}`}
        onClick={() => onChange(!checked)}
      >
        <span className="st-switch-knob" />
      </button>
    </Row>
  );
}
