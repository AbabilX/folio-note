import { useEffect, useState } from "react";
import type { Attachment } from "../../../lib/types";
import { loadAttachment } from "../../../lib/attachment-cache";

export function useAttachment(id: string) {
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadAttachment(id)
      .then((found) => !cancelled && setAttachment(found))
      .catch(() => !cancelled && setMissing(true));
    return () => {
      cancelled = true;
    };
  }, [id]);

  return { attachment, missing };
}
