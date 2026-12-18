import { useEffect, useRef } from "react";
import { PIN_LENGTH, digitsOnly } from "../model/pin-input";
import "./pin-boxes.css";

interface PinBoxesProps {
  label: string;
  value: string;
  onChange: (pin: string) => void;
  onComplete?: (pin: string) => void;
  disabled?: boolean;
  shakeCount?: number;
}

const BOX_POSITIONS = Array.from({ length: PIN_LENGTH }, (_, index) => index);

export function PinBoxes({ label, value, onChange, onComplete, disabled, shakeCount = 0 }: PinBoxesProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!disabled) inputRef.current?.focus();
  }, [disabled, shakeCount]);

  function typed(text: string) {
    const pin = digitsOnly(text);
    onChange(pin);
    if (pin.length === PIN_LENGTH) onComplete?.(pin);
  }

  return (
    <div
      key={shakeCount}
      className={`pin-boxes${shakeCount > 0 ? " pin-boxes-shake" : ""}`}
      onClick={() => inputRef.current?.focus()}
    >
      <input
        ref={inputRef}
        className="pin-boxes-input"
        type="password"
        inputMode="numeric"
        autoComplete="off"
        aria-label={label}
        maxLength={PIN_LENGTH}
        value={value}
        disabled={disabled}
        onChange={(event) => typed(event.target.value)}
      />
      {BOX_POSITIONS.map((position) => (
        <span
          key={position}
          className={`pin-box${position < value.length ? " pin-box-filled" : ""}${position === value.length ? " pin-box-next" : ""}`}
          aria-hidden="true"
        />
      ))}
    </div>
  );
}
