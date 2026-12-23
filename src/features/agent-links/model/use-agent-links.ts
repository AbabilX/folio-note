import { useCallback, useEffect, useState } from "react";
import { useToastStore } from "../../../stores/toast-store";
import type { AgentLink } from "./agent-link-types";
import { needsRestart } from "./planned-changes";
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

  async function runEach(ids: string[], action: (id: string) => Promise<AgentLink>): Promise<boolean> {
    setBusy(true);
    let allSucceeded = true;
    for (const id of ids) {
      try {
        await action(id);
      } catch (error) {
        allSucceeded = false;
        showError(error);
      }
    }
    await refresh();
    setBusy(false);
    return allSucceeded;
  }

  async function connect(ids: string[]): Promise<boolean> {
    const allSucceeded = await runEach(ids, agentLinksApi.connect);
    if (allSucceeded && needsRestart(links ?? [], ids)) useToastStore.getState().show("Restart Claude Desktop to pick up Folio Note.");
    return allSucceeded;
  }

  return {
    links,
    busy,
    connect,
    disconnect: (id: string) => runEach([id], agentLinksApi.disconnect),
  };
}
