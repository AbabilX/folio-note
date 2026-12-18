import { ACCENTS } from "../model/accents";
import { Row } from "./row";

export function ColorRow({ label, value, onChange }: { label: string; value: string; onChange: (id: string) => void }) {
  return (
    <Row label={label}>
      <div className="st-swatches" role="radiogroup" aria-label={label}>
        {ACCENTS.map((accent) => (
          <button
            key={accent.id}
            role="radio"
            aria-checked={accent.id === value}
            aria-label={accent.name}
            title={accent.name}
            className={`st-swatch${accent.id === value ? " st-swatch-on" : ""}`}
            style={{ background: accent.hex }}
            onClick={() => onChange(accent.id)}
          />
        ))}
      </div>
    </Row>
  );
}
