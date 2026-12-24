import { memo, useMemo } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import type { ToolCard } from "../model/agent-types";
import { stepKind, stepMeta, stepTarget, stepVerb } from "../model/step-info";
import { stepPreview } from "../model/step-preview";
import { ErrorDetails } from "../messages/error-details";
import { PageChip } from "./page-chip";
import { StepKindIcon, StepStatusIcon } from "./step-icon";
import { StepPreviewCard } from "./step-preview-card";
import { isWritingToPage } from "./writing-step";
import "./tool-step.css";
import "./step-preview.css";
import "./writing-step.css";

function errorText(tool: ToolCard): string {
  if (tool.status !== "failed") return "";
  return (tool.output ?? "").trim().slice(0, 2000);
}

interface ToolStepProps {
  tool: ToolCard;
  waiting?: boolean;
}

function ToolStepRow({ tool, waiting = false }: ToolStepProps) {
  const nodes = useTreeStore((state) => state.nodes);
  const titleOf = (id: number) => nodes.find((node) => node.id === id)?.title;
  const target = stepTarget(tool, titleOf);
  const targetNode = target?.pageId === undefined ? undefined : nodes.find((node) => node.id === target.pageId);
  const meta = stepMeta(tool, titleOf);
  const preview = useMemo(() => stepPreview(tool), [tool]);
  const error = errorText(tool);

  return (
    <div className={`ap-step ap-step-${tool.status}${!waiting && isWritingToPage(tool) ? " ap-step-writing" : ""}`}>
      <div className="ap-step-row">
        <StepKindIcon kind={stepKind(tool)} />
        <span className="ap-step-verb" title={stepVerb(tool)}>{stepVerb(tool)}</span>
        {target && <PageChip text={target.text} node={targetNode} />}
        {tool.status === "declined" && <span className="ap-step-tag">Declined</span>}
        <span className="ap-step-meta">{meta}</span>
        <StepStatusIcon status={tool.status} waiting={waiting} />
      </div>
      {error && <ErrorDetails raw={error} className="ap-step-error" />}
      {preview && <StepPreviewCard preview={preview} />}
    </div>
  );
}

export const ToolStep = memo(ToolStepRow);
