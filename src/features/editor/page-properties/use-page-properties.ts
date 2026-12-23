import { useEffect, useState } from "react";
import { notes } from "../../../lib/api-notes";
import type { PageProperties } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useLiveSyncStore } from "../../live-sync";
import { createPropertiesSaver } from "./properties-saver";

export function usePageProperties(pageId: number) {
  const tick = useLiveSyncStore((state) => state.tick);
  const [properties, setProperties] = useState<PageProperties | null>(null);
  const [saver] = useState(() =>
    createPropertiesSaver({
      read: () => notes.getPageProperties(pageId),
      write: (change) => notes.setPageProperties(pageId, change),
      onChange: setProperties,
      onError: (error) => useToastStore.getState().show(String(error)),
    }),
  );

  useEffect(() => {
    void saver.load();
  }, [saver, tick]);

  return { properties, save: saver.save };
}
