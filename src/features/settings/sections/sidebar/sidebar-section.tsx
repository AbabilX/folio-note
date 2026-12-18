import { useSettingsStore } from "../../../../stores/settings-store";
import { Group } from "../../rows/group";
import { SegmentedRow } from "../../rows/segmented-row";
import { SwitchRow } from "../../rows/switch-row";

export function SidebarSection() {
  const settings = useSettingsStore();
  const update = settings.update;

  return (
    <>
      <Group title="Spaces">
        <SwitchRow
          label="Swipe between spaces"
          description="Swipe left or right with two fingers on the sidebar."
          checked={settings.swipeEnabled}
          onChange={(value) => update("swipeEnabled", value)}
        />
        {settings.swipeEnabled && (
          <SegmentedRow
            label="Swipe sensitivity"
            description="High needs a shorter swipe."
            value={settings.swipeSensitivity}
            options={[
              { value: "low", label: "Low" },
              { value: "normal", label: "Normal" },
              { value: "high", label: "High" },
            ]}
            onChange={(value) => update("swipeSensitivity", value)}
          />
        )}
        <SwitchRow
          label="Show space dots"
          description="The row of spaces at the bottom of the sidebar."
          checked={settings.showSpaceDots}
          onChange={(value) => update("showSpaceDots", value)}
        />
      </Group>
      <Group title="Folders">
        <SegmentedRow
          label="Folders on start"
          description="Open the folders you had open last time, or start closed."
          value={settings.foldersOnStart}
          options={[
            { value: "remember", label: "Remember" },
            { value: "collapsed", label: "Collapsed" },
          ]}
          onChange={(value) => update("foldersOnStart", value)}
        />
      </Group>
    </>
  );
}
