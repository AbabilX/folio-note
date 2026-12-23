import { useState } from "react";
import { SwitcherDialog } from "./switcher-dialog";
import { useOpenSwitcherEvent, type SwitcherRequest } from "./use-switcher-triggers";

export function PageWindowSwitcher() {
  const [request, setRequest] = useState<SwitcherRequest | null>(null);
  useOpenSwitcherEvent(setRequest);

  return request === null ? null : (
    <SwitcherDialog initialQuery={request.query} tagSpaceId={request.tagSpaceId} besideOnly onClose={() => setRequest(null)} />
  );
}
