import { useCallback, useState } from "react";
import { SwitcherDialog } from "./switcher-dialog";
import { useRecordOpens } from "./use-record-opens";
import { useSwitcherTriggers } from "./use-switcher-triggers";

export { OPEN_SWITCHER_EVENT } from "./use-switcher-triggers";

export function QuickSwitcher() {
  const [open, setOpen] = useState(false);
  const toggle = useCallback(() => setOpen((value) => !value), []);
  const show = useCallback(() => setOpen(true), []);
  useRecordOpens();
  useSwitcherTriggers(toggle, show);

  return open ? <SwitcherDialog onClose={() => setOpen(false)} /> : null;
}
