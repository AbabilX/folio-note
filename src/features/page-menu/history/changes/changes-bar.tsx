interface ChangesBarProps {
  shown: boolean;
  summary: string;
  onToggle: (shown: boolean) => void;
}

export function ChangesBar({ shown, summary, onToggle }: ChangesBarProps) {
  return (
    <div className="vd-bar">
      <button type="button" role="switch" aria-checked={shown} className={`st-switch${shown ? " st-switch-on" : ""}`} aria-label="Show changes" onClick={() => onToggle(!shown)}>
        <span className="st-switch-knob" />
      </button>
      <span>Show changes</span>
      {shown && summary && (
        <span className="vd-summary" role="status">
          {summary}
        </span>
      )}
    </div>
  );
}
