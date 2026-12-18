import { usePanesStore } from "../../../stores/panes-store";
import { activateMainTab, closeMainTab } from "../tabs/main-tab-actions";
import { PaneTabs } from "./pane-tabs";

export function MainTabs() {
  const mainTabs = usePanesStore((state) => state.mainTabs);

  return <PaneTabs pane="main" list={mainTabs} label="Main pane tabs" onActivate={activateMainTab} onClose={closeMainTab} />;
}
