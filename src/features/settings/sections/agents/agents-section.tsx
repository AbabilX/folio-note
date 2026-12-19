import { HugeiconsIcon } from "@hugeicons/react";
import { useSettingsStore } from "../../../../stores/settings-store";
import { AgentLinksCard } from "../../../agent-links";
import { CopyBlock } from "../../rows/copy-block";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { AGENTS, connectInstructions } from "./connect-command";
import { useMcpPath } from "./mcp-path";
import "./agents.css";

const COMING_MODELS = [
  { name: "OpenRouter", description: "Many models with one key." },
  { name: "DeepSeek", description: "Your own DeepSeek API key." },
  { name: "Custom endpoint", description: "Any OpenAI-compatible URL and key." },
];

export function AgentsSection() {
  const agent = useSettingsStore((state) => state.agent);
  const update = useSettingsStore((state) => state.update);
  const mcpPath = useMcpPath();
  const instructions = connectInstructions(agent, mcpPath);

  return (
    <>
      <Group title="Your agent" note="Folio Note gives your agent tools to read and write your notes. Nothing leaves this computer.">
        <div className="st-agents" role="radiogroup" aria-label="Agent">
          {AGENTS.map((item) => (
            <button
              key={item.id}
              role="radio"
              aria-checked={item.id === agent}
              className={`st-agent${item.id === agent ? " st-agent-on" : ""}`}
              onClick={() => update("agent", item.id)}
            >
              <span className="st-agent-mark">
                <HugeiconsIcon icon={item.icon} size={22} strokeWidth={1.6} />
              </span>
              <span className="st-agent-name">{item.name}</span>
            </button>
          ))}
        </div>
        <div className="st-connect">
          <div className="st-row-description">{instructions.where}</div>
          <CopyBlock text={instructions.text} />
        </div>
      </Group>
      <AgentLinksCard />
      <Group title="AI model (coming soon)" note="Keys will be stored in your system credential manager, never in files.">
        {COMING_MODELS.map((model) => (
          <Row key={model.name} label={model.name} description={model.description} disabled>
            <span className="st-value">Soon</span>
          </Row>
        ))}
      </Group>
    </>
  );
}
