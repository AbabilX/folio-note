import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useTreeStore } from "../../../stores/tree-store";
import type { ToolCard } from "../model/agent-types";
import { changedLines, toolLabel } from "../model/steps";
import "./tool-step.css";

function formatInput(input: unknown): string {
  if (input === undefined || input === null) return "";
  if (typeof input === "string") return input;
  const text = JSON.stringify(input, null, 2);
  return text === "{}" ? "" : text;
}

function statusClass(status: ToolCard["status"]): string {
  if (status === "running" || status === "pending") return " ap-step-busy";
  if (status === "failed") return " ap-step-failed";
  if (status === "declined") return " ap-step-declined";
  return "";
}

function outputHeading(status: ToolCard["status"]): string {
  if (status === "failed") return "Error";
  if (status === "declined") return "Declined";
  return "Result";
}

export function ToolStep({ tool }: { tool: ToolCard }) {
  const [open, setOpen] = useState(false);
  const nodes = useTreeStore((state) => state.nodes);
  const label = toolLabel(tool, (id) => nodes.find((node) => node.id === id)?.title);
  const inputText = formatInput(tool.input);
  const finished = tool.status === "completed" || tool.status === "failed" || tool.status === "declined";
  const edits = tool.cairn_tool ? changedLines(tool.output) : null;

  return (
    <div className={`ap-step${statusClass(tool.status)}`}>
      <button type="button" className="ap-step-row" onClick={() => setOpen(!open)} aria-expanded={open}>
        <HugeiconsIcon className={`ap-step-arrow${open ? " ap-step-arrow-open" : ""}`} icon={ArrowRight01Icon} size={12} strokeWidth={2} />
        <span className="ap-step-label">{label}</span>
        {tool.status === "declined" && <span className="ap-step-tag">Declined</span>}
      </button>
      {open && (
        <div className="ap-step-detail">
          {inputText && (
            <>
              <div className="ap-step-heading">Input</div>
              <pre>{inputText}</pre>
            </>
          )}
          {edits ? (
            <>
              <div className="ap-step-heading">Changed lines</div>
              <div className="ap-step-summary">{edits.summary}</div>
              {edits.lines && <pre className="ap-step-lines">{edits.lines}</pre>}
            </>
          ) : (
            finished && (
              <>
                <div className="ap-step-heading">{outputHeading(tool.status)}</div>
                <pre>{tool.output || "(empty)"}</pre>
              </>
            )
          )}
        </div>
      )}
    </div>
  );
}
