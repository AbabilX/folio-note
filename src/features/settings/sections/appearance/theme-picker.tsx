import { useSettingsStore } from "../../../../stores/settings-store";
import { THEMES, type ThemeInfo } from "../../model/theme";

export function ThemePicker() {
  const theme = useSettingsStore((state) => state.theme);
  const update = useSettingsStore((state) => state.update);

  return (
    <div className="st-themes" role="radiogroup" aria-label="Theme">
      {THEMES.map((info) => (
        <button
          key={info.id}
          role="radio"
          aria-checked={info.id === theme}
          className={`st-theme${info.id === theme ? " st-theme-on" : ""}`}
          onClick={() => update("theme", info.id)}
        >
          {info.id === "system" ? <SystemPreview /> : <ThemePreview info={info} />}
          <span className="st-theme-name">{info.name}</span>
        </button>
      ))}
    </div>
  );
}

function ThemePreview({ info }: { info: ThemeInfo }) {
  const { sidebar, page, text, line } = info.preview;
  return (
    <span className="st-theme-preview" style={{ background: sidebar }}>
      <span className="st-theme-page" style={{ background: page, boxShadow: `0 0 0 1px ${line}` }}>
        <span className="st-theme-line" style={{ background: text, width: "62%" }} />
        <span className="st-theme-line" style={{ background: text, width: "84%", opacity: 0.45 }} />
        <span className="st-theme-line" style={{ background: text, width: "70%", opacity: 0.45 }} />
      </span>
    </span>
  );
}

function SystemPreview() {
  const light = THEMES.find((info) => info.id === "light")!;
  const dark = THEMES.find((info) => info.id === "dark")!;
  return (
    <span className="st-theme-split">
      <ThemePreview info={light} />
      <ThemePreview info={dark} />
    </span>
  );
}
