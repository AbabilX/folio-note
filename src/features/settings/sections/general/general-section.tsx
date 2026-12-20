import { useOpeningGlanceStore } from "../../../../app/opening-glance/opening-glance-store";
import { playBreezeSound } from "../../../../lib/sound/breeze-sound";
import { useSettingsStore } from "../../../../stores/settings-store";
import { QuickCaptureGroup } from "../../../quick-capture/settings/quick-capture-group";
import { AutoCheckSwitch } from "../../../updates";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { SegmentedRow } from "../../rows/segmented-row";
import { SwitchRow } from "../../rows/switch-row";
import { useAutostart } from "./use-autostart";

export function GeneralSection() {
  const startIn = useSettingsStore((state) => state.startIn);
  const openingGlance = useSettingsStore((state) => state.openingGlance);
  const startupSound = useSettingsStore((state) => state.startupSound);
  const keepRunning = useSettingsStore((state) => state.keepRunningInBackground);
  const update = useSettingsStore((state) => state.update);
  const replayOpening = useOpeningGlanceStore((state) => state.replay);
  const autostart = useAutostart();

  return (
    <>
      <Group title="Startup">
        <SwitchRow
          label="Keep running in background"
          description="Closing the window keeps Folio Note in the menu bar or tray. Quit from there to stop it."
          checked={keepRunning}
          onChange={(value) => update("keepRunningInBackground", value)}
        />
        <SwitchRow
          label="Open Folio Note at login"
          description={autostart.available ? "Starts quietly in the menu bar or tray, with no window." : "Only works in the Folio Note app."}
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
        <SwitchRow
          label="Opening glance"
          description="Show a brief animated welcome when Folio Note opens."
          checked={openingGlance}
          onChange={(value) => update("openingGlance", value)}
        />
        <SwitchRow
          label="Startup breeze sound"
          description="Play a soft natural wind breeze when Folio Note opens."
          checked={startupSound}
          onChange={(value) => update("startupSound", value)}
        />
        <Row label="Preview opening" description="Watch the animated opening glance and hear the breeze.">
          <div className="st-button-row">
            <button type="button" className="st-button" onClick={() => void playBreezeSound()}>
              Sound
            </button>
            <button type="button" className="st-button" onClick={replayOpening}>
              Replay
            </button>
          </div>
        </Row>
      </Group>
      <QuickCaptureGroup />
      <Group title="Updates">
        <AutoCheckSwitch />
      </Group>
      <Group title="Language">
        <Row label="App language" description="English for now. Bangla notes are fully supported.">
          <span className="st-value">English</span>
        </Row>
      </Group>
    </>
  );
}
