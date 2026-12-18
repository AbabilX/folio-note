import { type DragEvent, useEffect, useState } from "react";
import { useAgentPrefsStore } from "../../stores/agent-prefs-store";
import { useAgentStore } from "../../stores/agent-store";
import { Composer } from "./composer/composer";
import { attachNode, carriesCairnNode, droppedNodeId } from "./context-chips/attach-node";
import { AgentHeader } from "./header/agent-header";
import { MessageList } from "./messages/message-list";
import { pickAgent } from "./model/pick-agent";
import "./agent-panel.css";
import "./agent-panel-parts.css";
import "./agent-picker.css";

function useDetectAgents() {
  const detect = useAgentStore((state) => state.detect);
  const loadSummaries = useAgentStore((state) => state.loadSummaries);

  useEffect(() => {
    detect().then((found) => {
      const prefs = useAgentPrefsStore.getState();
      prefs.setAgent(pickAgent(prefs.agent, found));
    });
    void loadSummaries();
  }, [detect, loadSummaries]);
}

export function AgentPanel() {
  const wide = useAgentStore((state) => state.wide);
  const [dropping, setDropping] = useState(false);
  useDetectAgents();

  function onDragOver(event: DragEvent) {
    if (!carriesCairnNode(event.dataTransfer.types)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDropping(true);
  }

  function onDrop(event: DragEvent) {
    setDropping(false);
    const id = droppedNodeId(event.dataTransfer);
    if (id === null) return;
    event.preventDefault();
    attachNode(id);
  }

  return (
    <aside
      className={`agent-panel${wide ? " agent-panel-wide" : ""}${dropping ? " agent-panel-dropping" : ""}`}
      onDragOver={onDragOver}
      onDragLeave={() => setDropping(false)}
      onDrop={onDrop}
    >
      <AgentHeader />
      <MessageList />
      <Composer />
    </aside>
  );
}
