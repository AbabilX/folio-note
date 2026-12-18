import { usePanesStore } from "../../../stores/panes-store";
import { PanePlaceContext } from "../header/header-context";
import { tabKey } from "../model/pane-tabs";
import { SideTabs } from "../pane-tabs/side-tabs";
import { SideEmpty } from "./side-empty";
import { TabBody } from "./tab-body";
import "./side-pane.css";

export function SidePane({ leaving }: { leaving: boolean }) {
  const tabs = usePanesStore((state) => state.tabs);
  const activeKey = usePanesStore((state) => state.activeKey);
  const focused = usePanesStore((state) => state.focused === "side");
  const setFocused = usePanesStore((state) => state.setFocused);

  return (
    <section
      className={`sv-pane sv-side${leaving ? " sv-side-leaving" : ""}${focused ? " sv-pane-focused" : ""}`}
      aria-label="Side pane"
      data-pane="side"
      onPointerDownCapture={() => setFocused("side")}
      onFocusCapture={() => setFocused("side")}
    >
      <SideTabs />
      <div className="sv-side-body">
        {tabs.length === 0 && <SideEmpty />}
        {tabs.map((tab) => (
          <div key={tabKey(tab)} className="sv-tab-panel" role="tabpanel" hidden={tabKey(tab) !== activeKey}>
            <PanePlaceContext.Provider value={{ pane: "side", key: tabKey(tab) }}>
              <TabBody tab={tab} />
            </PanePlaceContext.Provider>
          </div>
        ))}
      </div>
    </section>
  );
}
