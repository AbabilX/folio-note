interface TaskCheckProps {
  checked: boolean;
  ticking: boolean;
  label: string;
  onToggle: () => void;
}

export function TaskCheck({ checked, ticking, label, onToggle }: TaskCheckProps) {
  const classes = `tk-check${checked ? " tk-check-on" : ""}${ticking ? " tk-check-ticking" : ""}`;

  return (
    <button type="button" role="checkbox" aria-checked={checked} aria-label={label} className={classes} data-task-action="toggle" onClick={onToggle}>
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d="M3.5 8.5 6.5 11.5 12.5 4.5" pathLength="1" />
      </svg>
    </button>
  );
}
