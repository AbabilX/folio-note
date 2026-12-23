import type { AgentLink } from "./model/agent-link-types";
import { plannedChanges } from "./model/planned-changes";

export function PlannedChangesList({ link }: { link: AgentLink }) {
  return (
    <ul className="al-dialog-changes">
      {plannedChanges(link).map((change) => (
        <li key={change}>{change}</li>
      ))}
    </ul>
  );
}
