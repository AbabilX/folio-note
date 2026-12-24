import { useEffect, useState } from "react";
import { notes } from "../../../lib/api-notes";
import type { PageProperties, PropertiesChange } from "../../../lib/types";
import { useToastStore } from "../../../stores/toast-store";
import { useDatabaseStore } from "../../database/store";
import { useLiveSyncStore } from "../../live-sync";
import { createPropertiesSaver } from "./properties-saver";
import { useRowInTable } from "./use-row-in-table";

async function writeAndTellTable(pageId: number, change: PropertiesChange): Promise<PageProperties> {
  const saved = await notes.setPageProperties(pageId, change);
  useDatabaseStore.getState().reloadOpen();
  return saved;
}

export function usePageProperties(pageId: number) {
  const tick = useLiveSyncStore((state) => state.tick);
  const rowInTable = useRowInTable(pageId);
  const [properties, setProperties] = useState<PageProperties | null>(null);
  const [saver] = useState(() =>
    createPropertiesSaver({
      read: () => notes.getPageProperties(pageId),
      write: (change) => writeAndTellTable(pageId, change),
      onChange: setProperties,
      onError: (error) => useToastStore.getState().show(String(error)),
    }),
  );

  useEffect(() => {
    void saver.load();
  }, [saver, tick, rowInTable]);

  return { properties, save: saver.save };
}
