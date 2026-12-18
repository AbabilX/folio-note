import { useEffect, useState } from "react";
import { notes } from "../../lib/api-notes";
import type { TextMatch } from "../../lib/types";

const TYPING_PAUSE_MS = 150;
const NO_MATCHES: TextMatch[] = [];

export function usePageTextSearch(query: string, spaceId: number | null, limit = 20): TextMatch[] {
  const [found, setFound] = useState<{ query: string; matches: TextMatch[] }>({ query: "", matches: NO_MATCHES });
  const wanted = query.trim();

  useEffect(() => {
    if (!wanted || spaceId === null) return;
    let stale = false;
    const timer = window.setTimeout(() => {
      notes
        .searchPages(wanted, spaceId, limit)
        .then((matches) => !stale && setFound({ query: wanted, matches }))
        .catch(() => !stale && setFound({ query: wanted, matches: NO_MATCHES }));
    }, TYPING_PAUSE_MS);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [wanted, spaceId, limit]);

  return wanted && found.query === wanted ? found.matches : NO_MATCHES;
}
