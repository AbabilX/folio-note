import { useSettingsStore } from "../../../../stores/settings-store";
import { Group } from "../../rows/group";
import { SegmentedRow } from "../../rows/segmented-row";
import { SwitchRow } from "../../rows/switch-row";

export function EditorSection() {
  const settings = useSettingsStore();
  const update = settings.update;

  return (
    <>
      <Group title="Text">
        <SegmentedRow
          label="Font"
          value={settings.editorFont}
          options={[
            { value: "sans", label: "Sans" },
            { value: "serif", label: "Serif" },
            { value: "mono", label: "Mono" },
          ]}
          onChange={(value) => update("editorFont", value)}
        />
        <SegmentedRow
          label="Text size"
          value={settings.textSize}
          options={[
            { value: "small", label: "Small" },
            { value: "default", label: "Default" },
            { value: "large", label: "Large" },
          ]}
          onChange={(value) => update("textSize", value)}
        />
        <SegmentedRow
          label="Line spacing"
          value={settings.lineSpacing}
          options={[
            { value: "compact", label: "Compact" },
            { value: "default", label: "Default" },
            { value: "relaxed", label: "Relaxed" },
          ]}
          onChange={(value) => update("lineSpacing", value)}
        />
        <SegmentedRow
          label="Page width"
          value={settings.pageWidth}
          options={[
            { value: "normal", label: "Normal" },
            { value: "wide", label: "Wide" },
            { value: "full", label: "Full" },
          ]}
          onChange={(value) => update("pageWidth", value)}
        />
      </Group>
      <Group title="Writing">
        <SwitchRow
          label="Spell check"
          description="Underline words macOS does not know."
          checked={settings.spellCheck}
          onChange={(value) => update("spellCheck", value)}
        />
        <SwitchRow
          label="Show “Saved” label"
          description="A small note at the top of the page after each save."
          checked={settings.showSavedLabel}
          onChange={(value) => update("showSavedLabel", value)}
        />
        <SwitchRow
          label="Smart markdown paste"
          description="Pasted markdown becomes headings, lists and tables."
          checked={settings.smartPaste}
          onChange={(value) => update("smartPaste", value)}
        />
      </Group>
    </>
  );
}
