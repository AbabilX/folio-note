import { useRef, useState } from "react";
import { Add01Icon, ArrowExpand01Icon, ArrowShrink01Icon, Cancel01Icon, Clock01Icon, Settings01Icon } from "@hugeicons/core-free-icons";
import { PeachMascot } from "../../../components/peach-mascot";
import { useShortcutLabel } from "../../../lib/shortcuts/use-shortcut-label";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { derivePanelMood, moodLabel } from "../model/agent-mood";
import { agentName } from "../model/setup";
import { IconButton } from "../shared/icon-button";
import { useDismiss } from "../shared/use-dismiss";
import { ThreadList } from "../thread-list/thread-list";
import { ThreadTitle } from "./thread-title";

export function AgentHeader() {
  const running = useAgentStore((state) => state.running);
  const starting = useAgentStore((state) => state.starting);
  const messages = useAgentStore((state) => state.thread.messages);
  const wide = useAgentStore((state) => state.wide);
  const newThread = useAgentStore((state) => state.newThread);
  const toggleWide = useAgentStore((state) => state.toggleWide);
  const setSetupOpen = useAgentStore((state) => state.setSetupOpen);
  const toggle = useLayoutStore((state) => state.toggle);
  const agents = useAgentStore((state) => state.agents);
  const chosenAgent = useAgentPrefsStore((state) => state.agent);
  const runsOn = agentName(agents, chosenAgent);
  const hideKeys = useShortcutLabel("toggle-agent-panel");
  const [historyOpen, setHistoryOpen] = useState(false);
  const historyRef = useRef<HTMLDivElement>(null);
  useDismiss(historyRef, historyOpen, () => setHistoryOpen(false));
  const mood = derivePanelMood(messages, running, starting);

  return (
    <header className="ap-head">
      <PeachMascot mood={mood} size={22} label={moodLabel(mood)} />
      <ThreadTitle />
      {runsOn && <span className="ap-head-agent" title={`This thread runs on ${runsOn}`}>{runsOn}</span>}
      <div className="ap-head-actions" ref={historyRef}>
        <IconButton icon={Settings01Icon} title="Agent setup" onClick={() => setSetupOpen(true)} />
        <IconButton icon={Clock01Icon} title="Past threads" active={historyOpen} onClick={() => setHistoryOpen(!historyOpen)} />
        <IconButton icon={Add01Icon} title="New thread" disabled={running} onClick={newThread} />
        <IconButton icon={wide ? ArrowShrink01Icon : ArrowExpand01Icon} title={wide ? "Make narrow" : "Make wide"} onClick={toggleWide} />
        <IconButton icon={Cancel01Icon} title={hideKeys ? `Hide (${hideKeys})` : "Hide"} onClick={() => toggle("right")} />
        {historyOpen && <ThreadList close={() => setHistoryOpen(false)} />}
      </div>
    </header>
  );
}
