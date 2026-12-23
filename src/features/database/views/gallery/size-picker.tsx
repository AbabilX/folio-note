import type { CardSize } from "../../model/view-config";

const SIZES: { id: CardSize; label: string }[] = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium" },
  { id: "large", label: "Large" },
];

export function SizePicker({ size, locked, onSize }: { size: CardSize; locked: boolean; onSize: (size: CardSize) => void }) {
  return (
    <div className="db-view-bar db-sizes" role="group" aria-label="Card size">
      {SIZES.map(({ id, label }) => (
        <button key={id} type="button" className="db-button db-size" aria-pressed={id === size} disabled={locked} onClick={() => onSize(id)}>
          {label}
        </button>
      ))}
    </div>
  );
}
