import { useState } from "react";
import { useAgentPrefsStore } from "../../../stores/agent-prefs-store";
import { EFFORTS, agentOption } from "../model/agents";
import { AgentColumn } from "./agent-column";
import { ModelColumn } from "./model-column";
import "./picker-foot.css";

export function ModelPicker({ close }: { close: () => void }) {
  const prefs = useAgentPrefsStore();
  const [viewing, setViewing] = useState(prefs.agent);
  const chosen = agentOption(prefs.agent);

  return (
    <div className="ap-popover ap-picker">
      <div className="ap-picker-columns">
        <AgentColumn viewing={viewing} chosen={prefs.agent} view={setViewing} />
        <ModelColumn agentId={viewing} done={close} />
      </div>
      <div className="ap-picker-foot">
        {chosen.effort && (
          <div className="ap-picker-row">
            <span>Effort</span>
            <div className="ap-segments" role="radiogroup" aria-label="Effort">
              {EFFORTS.map((effort) => (
                <button
                  key={effort.id}
                  role="radio"
                  aria-checked={prefs.effort === effort.id}
                  className={`ap-segment${prefs.effort === effort.id ? " ap-segment-on" : ""}`}
                  onClick={() => prefs.setEffort(effort.id)}
                >
                  {effort.name}
                </button>
              ))}
            </div>
          </div>
        )}
        <label className="ap-picker-row ap-switch-row">
          <span>
            Let the agent change my notes
            <span className="ap-picker-hint">{prefs.allowWrites ? "It can create and edit pages." : "It can only search and read."}</span>
          </span>
          <input
            type="checkbox"
            role="switch"
            className="ap-switch"
            checked={prefs.allowWrites}
            onChange={(event) => prefs.setAllowWrites(event.target.checked)}
          />
        </label>
      </div>
    </div>
  );
}
