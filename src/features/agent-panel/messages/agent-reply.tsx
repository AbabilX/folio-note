import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon } from "@hugeicons/core-free-icons";
import { workedLabel } from "../model/steps";
import type { AgentReply as AgentReplyData } from "../model/types";
import { ToolStep } from "../tool-step/tool-step";
import { CopyButton } from "./copy-button";
import { MarkdownView } from "./markdown-view";

function replyText(reply: AgentReplyData): string {
  return reply.parts.flatMap((part) => (part.type === "text" ? [part.text] : [])).join("\n\n");
}

function footer(reply: AgentReplyData): string {
  const worked = workedLabel(reply.seconds ?? 0, reply.steps ?? 0);
  return reply.stopped ? `Stopped · ${worked}` : worked;
}

export function AgentReply({ reply }: { reply: AgentReplyData }) {
  const text = replyText(reply);
  return (
    <div className="ap-reply">
      {reply.parts.map((part, index) => {
        if (part.type === "text") return <MarkdownView key={index} text={part.text} />;
        if (part.type === "tool") return <ToolStep key={part.id} step={part} />;
        return (
          <div key={index} className="ap-error">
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
          <span>{footer(reply)}</span>
          {text && <CopyButton text={text} />}
        </div>
      )}
    </div>
  );
}
