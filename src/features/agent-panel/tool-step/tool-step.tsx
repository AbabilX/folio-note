import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { useTreeStore } from "../../../stores/tree-store";
import { describeStep } from "../model/steps";
import type { ReplyPart } from "../model/types";
import "./tool-step.css";

type Step = Extract<ReplyPart, { type: "tool" }>;

export function ToolStep({ step }: { step: Step }) {
  const [open, setOpen] = useState(false);
  const nodes = useTreeStore((state) => state.nodes);
  const label = describeStep(step.name, step.input, (id) => nodes.find((node) => node.id === id)?.title);
  const state = !step.finished ? " ap-step-busy" : step.isError ? " ap-step-failed" : "";

  return (
    <div className={`ap-step${state}`}>
      <button className="ap-step-row" onClick={() => setOpen(!open)} aria-expanded={open}>
        <HugeiconsIcon className={`ap-step-arrow${open ? " ap-step-arrow-open" : ""}`} icon={ArrowRight01Icon} size={12} strokeWidth={2} />
        <span className="ap-step-label">{label}</span>
      </button>
      {open && (
        <div className="ap-step-detail">
          <div className="ap-step-heading">Input</div>
          <pre>{step.input}</pre>
          {step.finished && (
            <>
              <div className="ap-step-heading">{step.isError ? "Error" : "Result"}</div>
              <pre>{step.output || "(empty)"}</pre>
            </>
          )}
        </div>
      )}
    </div>
  );
}
