import { SwitchRow } from "../settings/rows/switch-row";
import { useUpdateSettingsStore } from "./update-settings-store";

export function AutoCheckSwitch() {
  const checkAutomatically = useUpdateSettingsStore((state) => state.checkAutomatically);
  const setCheckAutomatically = useUpdateSettingsStore((state) => state.setCheckAutomatically);

  return (
    <SwitchRow
      label="Check for updates automatically"
      description="Once at launch. Folio Note only reads the version list from its download server and sends nothing."
      checked={checkAutomatically}
      onChange={setCheckAutomatically}
    />
  );
}
