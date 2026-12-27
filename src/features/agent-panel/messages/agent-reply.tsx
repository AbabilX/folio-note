import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, ArrowDown01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { useAgentStore } from "../../../stores/agent-store";
import { useTreeStore } from "../../../stores/tree-store";
import { deriveReplyMood, moodLabel } from "../model/agent-mood";
import { editCardFor } from "../model/edit-card";
import { endLabel } from "../model/steps";
import type { AgentReply as AgentReplyData, ReplyPart } from "../model/types";
import { usageLabel } from "../model/usage";
import { waitingToolIds } from "../model/waiting-tools";
import { groupReplyParts, type GroupedReplyItem } from "../model/work-groups";
import { liveThoughtIndex } from "../model/live-thought";
import { AgentSetupCard } from "../setup/agent-setup-card";
import { ChatGptCard, UsageLimitCard, useChatGptSignedIn } from "../setup/chatgpt";
import { ToolStep } from "../tool-step/tool-step";
import { BlockedRow } from "./blocked-row";
import { CopyButton } from "./copy-button";
import { EditDiffCard } from "./edit-diff-card";
import { ExploredGroup } from "./explored-group";
import { PermissionCard } from "./permission-card";
import { PlanCard } from "./plan-card";
import { ErrorDetails } from "./error-details";
import { TextPart } from "./text-part";
import { ThoughtRow } from "./thought-row";
import { MoodMark } from "../shared/mood-mark";
import "./message-parts.css";

function replyText(reply: AgentReplyData): string {
  return reply.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
}

function isWorkItem(item: GroupedReplyItem): boolean {
  if (item.kind === "explored") return true;
  return item.part.type === "thought" || item.part.type === "tool" || item.part.type === "plan" || item.part.type === "notice";
}

export function AgentReply({ reply }: { reply: AgentReplyData }) {
  const agents = useAgentStore((state) => state.agents);
  const session = useAgentStore((state) => state.session);
  const setSetupOpen = useAgentStore((state) => state.setSetupOpen);
  const activeAgentId = useAgentPrefsStore((state) => state.agent);
  const nodes = useTreeStore((state) => state.nodes);
  const chatGptSignedIn = useChatGptSignedIn();
  const [traceOpen, setTraceOpen] = useState(true);

  const activeAgent = agents.find((agent) => agent.id === activeAgentId);
  const titleOf = (id: number) => nodes.find((node) => node.id === id)?.title;
  const items = groupReplyParts(reply.parts);
  const hasWork = items.some(isWorkItem);
  const text = replyText(reply);
  const end = endLabel(reply.end);
  const usage = usageLabel(reply.usage);
  const replyMood = deriveReplyMood(reply);
  const waiting = waitingToolIds(reply.parts);
  const liveThought = liveThoughtIndex(reply.parts, reply.running);

  function renderPart(part: ReplyPart, index: number) {
    if (part.type === "text") return <TextPart key={`text-${part.itemId}-${index}`} text={part.text} />;
    if (part.type === "thought") return <ThoughtRow key={`thought-${part.itemId}-${index}`} text={part.text} running={index === liveThought} />;
    if (part.type === "tool") {
      const card = editCardFor(part.tool, titleOf);
      if (card) return <EditDiffCard key={part.tool.id} tool={part.tool} card={card} waiting={waiting.has(part.tool.id)} />;
      return <ToolStep key={part.tool.id} tool={part.tool} waiting={waiting.has(part.tool.id)} />;
    }
    if (part.type === "permission") {
      return <PermissionCard key={part.request.request_id} replyId={reply.id} request={part.request} answer={part.answer} />;
    }
    if (part.type === "blocked") return <BlockedRow key={`blocked-${index}`} tool={part.tool} />;
    if (part.type === "plan") return <PlanCard key={`plan-${index}`} steps={part.steps} />;
    if (part.type === "notice") return <div key={`notice-${index}`} className="ap-notice">{part.text}</div>;
    if (part.type === "compacted") return <div key={`compacted-${index}`} className="ap-compacted" role="separator"><span>{part.text}</span></div>;
    if (part.type === "setup") {
      if (part.issue.action === "manage_usage") return <UsageLimitCard key={`setup-${index}`} message={part.issue.message} />;
      if (part.issue.action === "sign_in") {
        if (chatGptSignedIn) return <div key={`setup-${index}`} className="ap-notice">You are signed in to ChatGPT. Send your message again.</div>;
        return <ChatGptCard key={`setup-${index}`} active />;
      }
      if (part.issue.kind === "sign_in" && !part.issue.action && activeAgent) {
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
        <ErrorDetails raw={part.message} fallback="The agent stopped with an error." />
      </div>
    );
  }

  return (
    <div className="ap-reply">
      {!reply.running && end && hasWork && (
        <button type="button" className="ap-worked-toggle" aria-expanded={traceOpen} onClick={() => setTraceOpen(!traceOpen)}>
          <span>{end}</span>
          <HugeiconsIcon icon={traceOpen ? ArrowDown01Icon : ArrowRight01Icon} size={12} strokeWidth={2} />
        </button>
      )}
      {items.map((item) => {
        if (!reply.running && !traceOpen && isWorkItem(item)) return null;
        if (item.kind === "explored") {
          return <ExploredGroup key={item.key} label={item.label} tools={item.tools} running={item.running} />;
        }
        return renderPart(item.part, item.index);
      })}
      {reply.running ? (
        liveThought < 0 && <div className="ap-working">
          <MoodMark mood={replyMood} size={20} />
          <span>{moodLabel(replyMood)}</span>
        </div>
      ) : (
        <div className="ap-reply-foot">
          {!hasWork && end && <span>{end}</span>}
          {usage && <span className="ap-usage">{usage}</span>}
          {text && <CopyButton text={text} />}
        </div>
      )}
    </div>
  );
}
