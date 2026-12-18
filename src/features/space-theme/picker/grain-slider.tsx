export function GrainSlider({ value, onChange }: { value: number; onChange: (value: number) => void }) {
  return (
    <label className="tp-grain">
      <span className="tp-label">Grain</span>
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(value * 100)}
        aria-label="Grain"
        onChange={(event) => onChange(Number(event.target.value) / 100)}
      />
    </label>
  );
}
