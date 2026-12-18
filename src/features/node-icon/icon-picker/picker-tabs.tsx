export type PickerTab = "emoji" | "icons" | "upload";

const TABS: { id: PickerTab; label: string }[] = [
  { id: "emoji", label: "Emoji" },
  { id: "icons", label: "Icons" },
  { id: "upload", label: "Upload" },
];

interface PickerTabsProps {
  tab: PickerTab;
  onChange: (tab: PickerTab) => void;
}

export function PickerTabs({ tab, onChange }: PickerTabsProps) {
  return (
    <div className="ip-tabs" role="tablist">
      {TABS.map((item) => (
        <button
          key={item.id}
          role="tab"
          aria-selected={item.id === tab}
          className={`ip-tab${item.id === tab ? " ip-tab-on" : ""}`}
          onClick={() => onChange(item.id)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}
