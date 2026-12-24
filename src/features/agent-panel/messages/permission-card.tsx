import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { SquareLock01Icon } from "@hugeicons/core-free-icons";
import { PeachMascot } from "../../../components/peach-mascot";
import { useTreeStore } from "../../../stores/tree-store";
import type { PermissionRequest } from "../model/agent-types";
import { permissionCard } from "../model/permission";
import { parsePlanApproval } from "../model/plan-approval";
import { parseQuestionRequest } from "../model/question";
import { answerToolPermission } from "../model/send-message";
import { AskedChanges } from "./asked-changes";
import { PlanApprovalCard } from "./plan-approval-card";
import { QuestionCard } from "./question-card";
import "./cards.css";

interface PermissionCardProps {
  replyId: string;
  request: PermissionRequest;
  answer: string;
}

export function PermissionCard({ replyId, request, answer }: PermissionCardProps) {
  const nodes = useTreeStore((state) => state.nodes);
  const [busy, setBusy] = useState(false);
  const questions = parseQuestionRequest(request);
  if (questions) {
    return <QuestionCard replyId={replyId} request={request} questions={questions} answer={answer} />;
  }
  const approval = parsePlanApproval(request);
  if (approval) {
    return <PlanApprovalCard replyId={replyId} request={request} approval={approval} answer={answer} />;
  }
  const card = permissionCard(request, answer, (id) => nodes.find((node) => node.id === id)?.title);

  async function choose(optionId: string) {
    if (busy) return;
    setBusy(true);
    await answerToolPermission(replyId, request.request_id, optionId);
    setBusy(false);
  }

  return (
    <div className="ap-perm" role="group" aria-label={card.title}>
      <div className="ap-perm-head">
        {card.buttons.length > 0 ? (
          <PeachMascot mood="permission" size={22} />
        ) : (
          <HugeiconsIcon icon={SquareLock01Icon} size={14} strokeWidth={1.8} />
        )}
        <span className="ap-perm-title">{card.title}</span>
      </div>
      {card.changes.length > 0 && <AskedChanges changes={card.changes} more={card.more} />}
      {card.preview && <div className={`ap-perm-preview${request.tool.folio_tool ? " ap-perm-plain" : ""}`}>{card.preview}</div>}
      {card.buttons.length > 0 ? (
        <div className="ap-perm-actions">
          {card.buttons.map((button) => (
            <button
              key={button.id}
              type="button"
              disabled={busy}
              className={`ap-perm-btn ap-perm-btn-${button.tone}`}
              onClick={() => void choose(button.id)}
            >
              {button.name}
            </button>
          ))}
        </div>
      ) : (
        <div className="ap-perm-result">{card.result}</div>
      )}
    </div>
  );
}
