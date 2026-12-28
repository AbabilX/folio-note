import { useCallback, useState } from "react";
import { useShortcut } from "../../lib/shortcuts/use-shortcut";
import { isModalOpen } from "../new-item/create-new-item";
import { SpaceDialog } from "./space-dialog";
import { SwitcherDialog } from "./switcher-dialog";
import { useRecordOpens } from "./use-record-opens";
import { useSwitcherTriggers, type SwitcherRequest } from "./use-switcher-triggers";

export { OPEN_SWITCHER_EVENT } from "./use-switcher-triggers";
export { PageWindowSwitcher } from "./page-window-switcher";

export function QuickSwitcher() {
  const [openedWith, setOpenedWith] = useState<SwitcherRequest | "spaces" | null>(null);
  const close = () => setOpenedWith(null);
  const toggle = (event: KeyboardEvent) => {
    if (openedWith === null && isModalOpen()) return false;
    if (!event.repeat) setOpenedWith(openedWith === null || openedWith === "spaces" ? { query: "" } : null);
  };
  const show = useCallback((request: SwitcherRequest) => setOpenedWith(request), []);
  useRecordOpens();
  useSwitcherTriggers(toggle, show);
  useShortcut("switch-space", (event) => {
    if (openedWith === null && isModalOpen()) return false;
    if (!event.repeat) setOpenedWith(openedWith === "spaces" ? null : "spaces");
  });

  if (openedWith === "spaces") return <SpaceDialog onClose={close} />;
  return openedWith === null ? null : <SwitcherDialog initialQuery={openedWith.query} tagSpaceId={openedWith.tagSpaceId} onClose={close} />;
}
