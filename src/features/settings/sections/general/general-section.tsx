import { useSettingsStore } from "../../../../stores/settings-store";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { SegmentedRow } from "../../rows/segmented-row";
import { SwitchRow } from "../../rows/switch-row";
import { useAutostart } from "./use-autostart";

export function GeneralSection() {
  const startIn = useSettingsStore((state) => state.startIn);
  const update = useSettingsStore((state) => state.update);
  const autostart = useAutostart();

  return (
    <>
      <Group title="Startup">
        <SwitchRow
          label="Open at login"
          description={autostart.available ? "Start Folio Note when you log in to this computer." : "Only works in the Folio Note app."}
          checked={autostart.enabled}
          disabled={!autostart.available}
          onChange={autostart.change}
        />
        <SegmentedRow
          label="Start in"
          description="What you see when Folio Note opens."
          value={startIn}
          options={[
            { value: "last-page", label: "Last page" },
            { value: "home", label: "Home" },
          ]}
          onChange={(value) => update("startIn", value)}
        />
      </Group>
      <Group title="Language">
        <Row label="App language" description="English for now. Bangla notes are fully supported.">
          <span className="st-value">English</span>
        </Row>
      </Group>
    </>
  );
}
