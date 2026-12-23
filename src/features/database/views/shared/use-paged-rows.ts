import { useEffect, useState } from "react";
import type { DatabaseRow } from "../../../../lib/types";

export function usePagedRows(rows: DatabaseRow[], step: number, mustShowId: number | null) {
  const [limit, setLimit] = useState(step);
  const needed = mustShowId === null ? 0 : rows.findIndex(({ node }) => node.id === mustShowId) + 1;
  const size = Math.max(limit, needed);

  useEffect(() => {
    if (size > limit) setLimit(size);
  }, [size, limit]);

  return { shown: rows.slice(0, size), hiddenCount: Math.max(0, rows.length - size), showMore: () => setLimit(size + step) };
}
