import { useEffect, useState } from "react";
import { fileUrl } from "../../../lib/api-notes";
import type { Attachment } from "../../../lib/types";

interface FileBytes {
  bytes: ArrayBuffer | null;
  error: string | null;
}

export function useFileBytes(attachment: Attachment): FileBytes {
  const [result, setResult] = useState<FileBytes>({ bytes: null, error: null });

  useEffect(() => {
    let cancelled = false;
    fetch(fileUrl(attachment))
      .then((response) => {
        if (!response.ok) throw new Error(`Could not read the file (${response.status})`);
        return response.arrayBuffer();
      })
      .then((bytes) => !cancelled && setResult({ bytes, error: null }))
      .catch((error) => !cancelled && setResult({ bytes: null, error: String(error.message ?? error) }));
    return () => {
      cancelled = true;
    };
  }, [attachment]);

  return result;
}
