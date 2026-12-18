import { useEffect, useState } from "react";
import { loadAttachment } from "../../../lib/attachment-cache";
import type { Attachment } from "../../../lib/types";

export function useTabAttachment(id: string) {
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    loadAttachment(id)
      .then((found) => !cancelled && setAttachment(found))
      .catch((reason) => !cancelled && setError(String(reason)));
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { attachment, error };
}
