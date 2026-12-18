import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { endLabel } from "../model/steps";
import type { AgentReply as AgentReplyData } from "../model/types";
import { usageLabel } from "../model/usage";
import { AgentSetupCard } from "../setup/agent-setup-card";
import { ToolStep } from "../tool-step/tool-step";
import { BlockedRow } from "./blocked-row";
import { CopyButton } from "./copy-button";
import { MarkdownView } from "./markdown-view";
import { PermissionCard } from "./permission-card";
import { PlanCard } from "./plan-card";
import { ThoughtRow } from "./thought-row";
import "./message-parts.css";

function replyText(reply: AgentReplyData): string {
  return reply.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
}

export function AgentReply({ reply }: { reply: AgentReplyData }) {
  const agents = useAgentStore((state) => state.agents);
  const session = useAgentStore((state) => state.session);
  const setSetupOpen = useAgentStore((state) => state.setSetupOpen);
  const activeAgentId = useAgentPrefsStore((state) => state.agent);
  const activeAgent = agents.find((agent) => agent.id === activeAgentId);
  const text = replyText(reply);
  const end = endLabel(reply.end);
  const usage = usageLabel(reply.usage);

  return (
    <div className="ap-reply">
      {reply.parts.map((part, index) => {
        if (part.type === "text") return <MarkdownView key={`text-${part.itemId}-${index}`} text={part.text} />;
        if (part.type === "thought") return <ThoughtRow key={`thought-${part.itemId}-${index}`} text={part.text} running={reply.running} />;
        if (part.type === "tool") return <ToolStep key={part.tool.id} tool={part.tool} />;
        if (part.type === "permission") {
          return <PermissionCard key={part.request.request_id} replyId={reply.id} request={part.request} answer={part.answer} />;
        }
        if (part.type === "blocked") return <BlockedRow key={`blocked-${index}`} tool={part.tool} />;
        if (part.type === "plan") return <PlanCard key={`plan-${index}`} steps={part.steps} />;
        if (part.type === "notice") return <div key={`notice-${index}`} className="ap-notice">{part.text}</div>;
        if (part.type === "setup") {
          if (part.issue.kind === "sign_in" && activeAgent) {
            return <AgentSetupCard key={`setup-${index}`} agent={activeAgent} session={session} active issue={part.issue} />;
          }
          return (
            <div key={`setup-${index}`} className="ap-error">
              <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.7} />
              <div className="ap-setup-inline">
                <span>{part.issue.message}</span>
                <button type="button" className="ap-setup-link" onClick={() => setSetupOpen(true)}>
                  Open agent setup
                </button>
              </div>
            </div>
          );
        }
        return (
          <div key={`error-${index}`} className="ap-error">
            <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.7} />
            <span>{part.message}</span>
          </div>
        );
      })}
      {reply.running ? (
        <div className="ap-working">
          <span className="ap-dots" aria-hidden="true"><i /><i /><i /></span>
          Working
        </div>
      ) : (
        <div className="ap-reply-foot">
          <span>{end}</span>
          {usage && <span className="ap-usage">{usage}</span>}
          {text && <CopyButton text={text} />}
        </div>
      )}
    </div>
  );
}
