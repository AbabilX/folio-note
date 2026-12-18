import { useEffect, useState } from "react";
import { notes } from "../../../lib/api-notes";
import { countCharacters, countWords, pageText } from "../model/page-stats";

export function usePageStats(pageId: number | null) {
  const [stats, setStats] = useState<{ words: number; characters: number } | null>(null);

  useEffect(() => {
    if (pageId === null) return;
    let cancelled = false;
    notes
      .getPage(pageId)
      .then((page) => {
        const text = pageText(page.content);
        if (!cancelled) setStats({ words: countWords(text), characters: countCharacters(text) });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pageId]);

  return stats;
}
