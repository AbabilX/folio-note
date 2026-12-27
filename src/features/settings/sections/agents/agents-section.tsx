import { HugeiconsIcon } from "@hugeicons/react";
import { useSettingsStore } from "../../../../stores/settings-store";
import { AgentLinksCard } from "../../../agent-links";
import { ChatGptCard } from "../../../agent-panel/setup/chatgpt";
import { OpenRouterCard } from "../../../agent-panel/setup/openrouter";
import { CopyBlock } from "../../rows/copy-block";
import { Group } from "../../rows/group";
import { Row } from "../../rows/row";
import { AGENTS, connectInstructions } from "./connect-command";
import { useMcpPath } from "./mcp-path";
import "./agents.css";

const COMING_MODELS = [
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
      <Group title="Your agent" note="Folio Note gives your agent tools to read and write your notes. The tools run on this computer. What the agent reads goes to the AI service that agent uses.">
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
      <Group title="ChatGPT" note="Use your ChatGPT plan as the agent in the panel and for ⌘J edits. Folio Note keeps the sign-in in chatgpt.json in its data folder (owner-only), never in the notes database or backups.">
        <ChatGptCard />
      </Group>
      <Group title="OpenRouter" note="Use OpenRouter as the agent in the panel and for ⌘J edits. Folio Note keeps the key in openrouter.json in its data folder (owner-only), never in the notes database or backups.">
        <OpenRouterCard />
      </Group>
      <Group title="More models (coming soon)">
        {COMING_MODELS.map((model) => (
          <Row key={model.name} label={model.name} description={model.description} disabled>
            <span className="st-value">Soon</span>
          </Row>
        ))}
      </Group>
    </>
  );
}
