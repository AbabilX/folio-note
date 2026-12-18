import type { DragEvent } from "react";
import { usePanesStore } from "../../../stores/panes-store";
import { dropZoneFor } from "../model/drop-zone";
import { highlightBox, type Box } from "../model/highlight-box";
import { planDrop, type DropPlan, type Highlight } from "../model/drop-plan";
import type { PaneTab } from "../model/pane-tabs";
import { mainPageId } from "./apply-drop";

export interface DropPreview {
  plan: DropPlan;
  box: Box | null;
}

function paneUnder(event: DragEvent): HTMLElement | null {
  const target = event.target;
  return target instanceof Element ? target.closest<HTMLElement>("[data-pane]") : null;
}

function boxOfPane(container: HTMLElement, highlight: Highlight): Box | null {
  const element = container.querySelector<HTMLElement>(`[data-pane="${highlight.pane}"]`);
  if (!element) return null;
  return highlightBox(highlight.part, element.getBoundingClientRect(), container.getBoundingClientRect());
}

export function previewAt(event: DragEvent, container: HTMLElement, tab: PaneTab): DropPreview | null {
  const paneElement = paneUnder(event);
  if (!paneElement) return null;
  const pane = paneElement.dataset.pane === "side" ? "side" : "main";
  const { tabs, activeKey, sideOpen } = usePanesStore.getState();
  const zone = dropZoneFor(event.clientX, paneElement.getBoundingClientRect(), sideOpen ? 2 : 1);
  const plan = planDrop({ zone, pane, tab, mainPageId: mainPageId(), list: { tabs, activeKey }, sideOpen });
  const box = plan.highlight ? boxOfPane(container, plan.highlight) : null;
  return { plan, box };
}
