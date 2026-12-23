import { useCallback, useState } from "react";
import { SwitcherDialog } from "./switcher-dialog";
import { useRecordOpens } from "./use-record-opens";
import { useSwitcherTriggers, type SwitcherRequest } from "./use-switcher-triggers";

export { OPEN_SWITCHER_EVENT } from "./use-switcher-triggers";
export { PageWindowSwitcher } from "./page-window-switcher";

export function QuickSwitcher() {
  const [openedWith, setOpenedWith] = useState<SwitcherRequest | null>(null);
  const toggle = useCallback(() => setOpenedWith((value) => (value === null ? { query: "" } : null)), []);
  const show = useCallback((request: SwitcherRequest) => setOpenedWith(request), []);
  useRecordOpens();
  useSwitcherTriggers(toggle, show);

  return openedWith === null ? null : <SwitcherDialog initialQuery={openedWith.query} tagSpaceId={openedWith.tagSpaceId} onClose={() => setOpenedWith(null)} />;
}
