import { useCallback, useEffect, useState } from "react";
import { useToastStore } from "../../../stores/toast-store";
import type { AgentLink } from "./agent-link-types";
import { agentLinksApi } from "./agent-links-api";

function showError(error: unknown) {
  useToastStore.getState().show(String(error));
}

export function useAgentLinks() {
  const [links, setLinks] = useState<AgentLink[] | null>(null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      setLinks(await agentLinksApi.list());
    } catch (error) {
      showError(error);
      setLinks([]);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  async function runEach(ids: string[], action: (id: string) => Promise<AgentLink>) {
    setBusy(true);
    for (const id of ids) {
      await action(id).catch(showError);
    }
    await refresh();
    setBusy(false);
  }

  return {
    links,
    busy,
    connect: (ids: string[]) => runEach(ids, agentLinksApi.connect),
    disconnect: (id: string) => runEach([id], agentLinksApi.disconnect),
  };
}
