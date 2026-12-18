import { useEffect, useState } from "react";
import { notes } from "../../../lib/api-notes";
import type { PageVersion, PageVersionBody } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";

function report(error: unknown) {
  useToastStore.getState().show(String(error));
}

export function useVersions(pageId: number) {
  const [versions, setVersions] = useState<PageVersion[] | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [body, setBody] = useState<PageVersionBody | null>(null);

  useEffect(() => {
    notes
      .listVersions(pageId)
      .then((list) => {
        setVersions(list);
        setSelectedId(list[0]?.id ?? null);
      })
      .catch(report);
  }, [pageId]);

  useEffect(() => {
    if (selectedId === null) return;
    let cancelled = false;
    notes
      .getVersion(selectedId)
      .then((version) => !cancelled && setBody(version))
      .catch(report);
    return () => {
      cancelled = true;
    };
  }, [selectedId]);

  return { versions, selectedId, setSelectedId, body };
}
