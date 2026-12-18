import { useSettingsStore } from "../../../../stores/settings-store";
import { SpaceColorsButton } from "../../../space-theme";
import { Row } from "../../rows/row";
import { ColorRow } from "../../rows/color-row";
import { Group } from "../../rows/group";
import { SegmentedRow } from "../../rows/segmented-row";
import { SwitchRow } from "../../rows/switch-row";
import { ThemePicker } from "./theme-picker";
import "./theme-picker.css";

export function AppearanceSection() {
  const settings = useSettingsStore();
  const update = settings.update;

  return (
    <>
      <Group title="Theme">
        <ThemePicker />
      </Group>
      <Group>
        <ColorRow label="Accent color" value={settings.accent} onChange={(id) => update("accent", id as typeof settings.accent)} />
        <SegmentedRow
          label="Sidebar"
          description="Space colors, or the same color as the theme."
          value={settings.sidebarStyle}
          options={[
            { value: "gradient", label: "Gradient" },
            { value: "plain", label: "Plain" },
          ]}
          onChange={(value) => update("sidebarStyle", value)}
        />
        <Row label="Space colors" description="Each space has its own sidebar colors. Pages keep the theme above.">
          <SpaceColorsButton />
        </Row>
        <SegmentedRow
          label="Interface size"
          value={settings.interfaceSize}
          options={[
            { value: "small", label: "Small" },
            { value: "default", label: "Default" },
            { value: "large", label: "Large" },
          ]}
          onChange={(value) => update("interfaceSize", value)}
        />
        <SwitchRow
          label="Reduce motion"
          description="Turn off sliding and swipe animations."
          checked={settings.reduceMotion}
          onChange={(value) => update("reduceMotion", value)}
        />
      </Group>
    </>
  );
}
