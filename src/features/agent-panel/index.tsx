import { type DragEvent, useEffect, useState } from "react";
import { useAgentPrefsStore } from "../../stores/agent-prefs-store";
import { useAgentStore } from "../../stores/agent-store";
import { useLayoutStore } from "../../stores/layout-store";
import { addFiles, carriesFiles } from "./attachments/add-attachments";
import { Composer } from "./composer/composer";
import { attachNode, carriesFolioNode, droppedNodeId } from "./context-chips/attach-node";
import { useAutoMentions } from "./context-chips/use-auto-mentions";
import { AgentHeader } from "./header/agent-header";
import { ChangesBar } from "./messages/changes-bar";
import { ExitedBanner } from "./messages/exited-banner";
import { MessageList } from "./messages/message-list";
import { startThreadSession } from "./model/session-lifecycle";
import { SetupDialog } from "./setup/setup-dialog";
import "./agent-panel.css";
import "./agent-panel-parts.css";
import "./agent-picker.css";

function useAgentPanelSession() {
  const rightOpen = useLayoutStore((state) => state.rightOpen);
  const loaded = useAgentStore((state) => state.loaded);
  const threadId = useAgentStore((state) => state.thread.id);
  const loadAgents = useAgentStore((state) => state.loadAgents);
  const loadSummaries = useAgentStore((state) => state.loadSummaries);
  const agent = useAgentPrefsStore((state) => state.agent);

  useEffect(() => {
    if (!rightOpen || loaded) return;
    void loadAgents();
    void loadSummaries();
  }, [rightOpen, loaded, loadAgents, loadSummaries]);

  useEffect(() => {
    if (!rightOpen || !loaded) return;
    const state = useAgentStore.getState();
    if (state.session?.agent === agent && !state.exited) return;
    void startThreadSession(agent, threadId);
  }, [rightOpen, loaded, threadId, agent]);
}

export function AgentPanel() {
  const wide = useAgentStore((state) => state.wide);
  const [dropping, setDropping] = useState(false);
  useAgentPanelSession();
  useAutoMentions();

  function onDragOver(event: DragEvent) {
    const types = event.dataTransfer.types;
    if (!carriesFolioNode(types) && !carriesFiles(types)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "copy";
    setDropping(true);
  }

  function onDrop(event: DragEvent) {
    setDropping(false);
    if (event.dataTransfer.files.length > 0) {
      event.preventDefault();
      void addFiles(Array.from(event.dataTransfer.files));
      return;
    }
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
      <ExitedBanner />
      <ChangesBar />
      <Composer />
      <SetupDialog />
    </aside>
  );
}
