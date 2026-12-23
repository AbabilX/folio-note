import { useEffect, useState } from "react";
import { notes } from "../../../lib/api-notes";
import type { TagCount } from "../../../lib/types";

export function useTagSuggestions(spaceId: number | null): TagCount[] {
  const [all, setAll] = useState<TagCount[]>([]);

  useEffect(() => {
    let cancelled = false;
    notes
      .listTags(spaceId)
      .then((found) => !cancelled && setAll(found))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [spaceId]);

  return all;
}
