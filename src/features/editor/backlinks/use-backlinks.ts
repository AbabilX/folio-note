import { useEffect, useState } from "react";
import { notes } from "../../../lib/api-notes";
import type { Backlinks } from "../../../lib/types";
import { useLiveSyncStore } from "../../live-sync";

export function useBacklinks(pageId: number): Backlinks | null {
  const tick = useLiveSyncStore((state) => state.tick);
  const [found, setFound] = useState<Backlinks | null>(null);

  useEffect(() => {
    let cancelled = false;
    notes
      .getBacklinks(pageId)
      .then((result) => !cancelled && setFound(result))
      .catch(() => !cancelled && setFound(null));
    return () => {
      cancelled = true;
    };
  }, [pageId, tick]);

  return found;
}
