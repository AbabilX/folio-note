import { useEffect } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ChatGptIcon } from "@hugeicons/core-free-icons";
import { useAgentPrefsStore } from "../../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../../stores/agent-store";
import { manageUsage } from "./model/chatgpt-actions";
import { useChatGptStore } from "./model/chatgpt-store";
import { CHATGPT_ID, planLine } from "./model/chatgpt-text";
import "./chatgpt.css";

/** Under the composer: whose plan is used, and where to see how much is left. */
export function PlanLine() {
  const agent = useAgentPrefsStore((state) => state.agent);
  const session = useAgentStore((state) => state.session);
  const running = useAgentStore((state) => state.running);
  const { status, load } = useChatGptStore();

  useEffect(() => {
    if (agent === CHATGPT_ID) void load();
  }, [agent, session, running, load]);

  const line = planLine(agent, status);
  if (!line) return null;
  return (
    <div className="gpt-plan-line">
      <HugeiconsIcon icon={ChatGptIcon} size={13} strokeWidth={1.7} />
      <span>{line.text}</span>
      <button type="button" className="gpt-plan-action" onClick={() => (line.signedIn ? manageUsage() : useAgentStore.getState().setSetupOpen(true))}>
        {line.action}
      </button>
    </div>
  );
}
