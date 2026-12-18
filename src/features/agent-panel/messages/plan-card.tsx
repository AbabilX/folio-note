import { HugeiconsIcon } from "@hugeicons/react";
import { Tick02Icon } from "@hugeicons/core-free-icons";
import type { PlanStep } from "../model/agent-types";
import "./cards.css";

export function PlanCard({ steps }: { steps: PlanStep[] }) {
  if (steps.length === 0) return null;

  return (
    <div className="ap-plan">
      <div className="ap-plan-title">Plan</div>
      <ul className="ap-plan-list">
        {steps.map((step, index) => (
          <li key={index} className={`ap-plan-item ap-plan-${step.status}`}>
            <span className="ap-plan-mark" aria-hidden="true">
              {step.status === "completed" ? <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.2} /> : <i />}
            </span>
            <span>{step.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
