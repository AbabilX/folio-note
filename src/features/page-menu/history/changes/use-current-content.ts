import { useEffect, useState } from "react";
import { notes } from "../../../../lib/api-notes";
import { useToastStore } from "../../../../stores/toast-store";

export function useCurrentContent(pageId: number): string | null {
  const [content, setContent] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    notes
      .getPage(pageId)
      .then((page) => !cancelled && setContent(page.content))
      .catch((error) => useToastStore.getState().show(String(error)));
    return () => {
      cancelled = true;
    };
  }, [pageId]);

  return content;
}
