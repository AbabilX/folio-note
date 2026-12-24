import type { AskedChange } from "../model/batch-preview";
import { StepKindIcon } from "../tool-step/step-icon";
import "./asked-changes.css";

export function AskedChanges({ changes, more }: { changes: AskedChange[]; more: number }) {
  return (
    <ul className="ap-asked">
      {changes.map((change, index) => (
        <li key={index} className="ap-asked-row">
          <StepKindIcon kind={change.kind} />
          <span className="ap-asked-text">
            <span className="ap-asked-label">{change.label}</span>
            {change.detail && <span className="ap-asked-detail">{change.detail}</span>}
          </span>
        </li>
      ))}
      {more > 0 && <li className="ap-asked-more">and {more} more</li>}
    </ul>
  );
}
