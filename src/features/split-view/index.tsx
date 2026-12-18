import { useMemo, useRef, useState, type ReactNode } from "react";
import { usePanesStore } from "../../stores/panes-store";
import { Divider } from "./divider/divider";
import { DropHighlight } from "./drop-overlay/drop-highlight";
import { useContentDrop } from "./drop-overlay/use-content-drop";
import { SplitHeaderContext } from "./header/header-context";
import { SplitHeader } from "./header/split-header";
import { useElementWidth } from "./layout/use-element-width";
import { usePresence } from "../../lib/motion/use-presence";
import { useMainTabsSync } from "./layout/use-main-tabs-sync";
import { clampRatio } from "./model/ratio";
import { MainTabs } from "./pane-tabs/main-tabs";
import { useSplitShortcuts } from "./shortcuts/use-split-shortcuts";
import { SidePane } from "./side-pane/side-pane";
import "./split-view.css";
import "./divider/divider.css";

export { SplitToggleButton } from "./split-toggle-button";
export { useSplitHeader } from "./header/header-context";

interface SplitViewProps {
  main: ReactNode;
  leading?: ReactNode;
  trailing?: ReactNode;
}

export function SplitView({ main, leading, trailing }: SplitViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [slot, setSlot] = useState<HTMLDivElement | null>(null);
  const width = useElementWidth(containerRef);
  const sideOpen = usePanesStore((state) => state.sideOpen);
  const ratio = usePanesStore((state) => state.ratio);
  const setFocused = usePanesStore((state) => state.setFocused);
  const mainFocused = usePanesStore((state) => state.focused === "main");
  const sideOnLeft = usePanesStore((state) => state.sideOnLeft);
  const { shown, leaving } = usePresence(sideOpen);
  const { box, dropProps } = useContentDrop(containerRef);
  const headerSlot = useMemo(() => ({ split: shown, slot }), [shown, slot]);
  useSplitShortcuts();
  useMainTabsSync();

  const mainShare = shown ? clampRatio(ratio, width) : 1;

  return (
    <SplitHeaderContext.Provider value={headerSlot}>
      <div className="sv-frame">
        {shown && <SplitHeader leading={leading} trailing={trailing} slotRef={setSlot} />}
        <div className={`sv${sideOnLeft ? " sv-side-first" : ""}`} ref={containerRef} {...dropProps}>
          <section
            className={`sv-pane sv-main${shown && mainFocused ? " sv-pane-focused" : ""}`}
            aria-label="Main pane"
            data-pane="main"
            style={{ flexBasis: `${mainShare * 100}%` }}
            onPointerDownCapture={() => setFocused("main")}
            onFocusCapture={() => setFocused("main")}
          >
            {shown && <MainTabs />}
            <div className="sv-main-body">
              <div className="sv-main-scroll">{main}</div>
            </div>
          </section>
          {shown && <Divider containerRef={containerRef} />}
          {shown && <SidePane leaving={leaving} />}
          {box && <DropHighlight box={box} />}
        </div>
      </div>
    </SplitHeaderContext.Provider>
  );
}
