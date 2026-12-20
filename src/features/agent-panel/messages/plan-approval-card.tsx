import { useState } from "react";
import { PeachMascot } from "../../../components/peach-mascot";
import type { PermissionRequest } from "../model/agent-types";
import { planResult, type PlanApproval } from "../model/plan-approval";
import { answerToolPermission } from "../model/send-message";
import { MarkdownView } from "./markdown-view";
import "./cards.css";
import "./plan-approval.css";

interface PlanApprovalCardProps {
  replyId: string;
  request: PermissionRequest;
  approval: PlanApproval;
  answer: string;
}

export function PlanApprovalCard({ replyId, request, approval, answer }: PlanApprovalCardProps) {
  const [modeId, setModeId] = useState(approval.modes[0].id);
  const [busy, setBusy] = useState(false);

  async function choose(optionId: string) {
    if (busy) return;
    setBusy(true);
    await answerToolPermission(replyId, request.request_id, optionId);
    setBusy(false);
  }

  return (
    <div className="ap-perm ap-plan" role="group" aria-label="Plan ready">
      <div className="ap-perm-head">
        <PeachMascot mood="permission" size={22} />
        <span className="ap-perm-title">Plan ready · nothing has changed yet</span>
      </div>
      {approval.plan && <div className="ap-plan-body"><MarkdownView text={approval.plan} /></div>}
      {answer ? (
        <div className="ap-perm-result">{planResult(approval, answer)}</div>
      ) : (
        <div className="ap-perm-actions">
          <label className="ap-plan-mode">
            Then use
            <select value={modeId} disabled={busy} onChange={(event) => setModeId(event.target.value)}>
              {approval.modes.map((mode) => <option key={mode.id} value={mode.id}>{mode.name}</option>)}
            </select>
          </label>
          <button type="button" disabled={busy} className="ap-perm-btn ap-perm-btn-allow" onClick={() => void choose(modeId)}>
            Approve
          </button>
          <button type="button" disabled={busy} className="ap-perm-btn ap-perm-btn-deny" onClick={() => void choose(approval.keepId)}>
            Keep planning
          </button>
        </div>
      )}
    </div>
  );
}
