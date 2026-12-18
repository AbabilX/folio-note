interface SheetTabsProps {
  names: string[];
  active: string;
  onPick: (name: string) => void;
}

export function SheetTabs({ names, active, onPick }: SheetTabsProps) {
  return (
    <div className="vw-sheet-tabs" role="tablist">
      {names.map((name) => (
        <button
          key={name}
          role="tab"
          aria-selected={name === active}
          className={`vw-sheet-tab${name === active ? " vw-sheet-tab-active" : ""}`}
          onClick={() => onPick(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
