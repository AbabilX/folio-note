import { useEffect } from "react";
import { useShortcut } from "../../lib/shortcuts/use-shortcut";

export const OPEN_SWITCHER_EVENT = "folio:open-switcher";

export interface SwitcherRequest {
  query: string;
  tagSpaceId?: number;
}

type RequestDetail = { query?: string; spaceId?: number | null } | null;

export function useOpenSwitcherEvent(open: (request: SwitcherRequest) => void) {
  useEffect(() => {
    const openWithQuery = (event: Event) => {
      const detail = (event as CustomEvent<RequestDetail>).detail;
      open({ query: detail?.query ?? "", tagSpaceId: detail?.spaceId ?? undefined });
    };
    window.addEventListener(OPEN_SWITCHER_EVENT, openWithQuery);
    return () => window.removeEventListener(OPEN_SWITCHER_EVENT, openWithQuery);
  }, [open]);
}

export function useSwitcherTriggers(toggle: (event: KeyboardEvent) => boolean | void, open: (request: SwitcherRequest) => void) {
  useShortcut("quick-switcher", toggle);
  useOpenSwitcherEvent(open);
}
