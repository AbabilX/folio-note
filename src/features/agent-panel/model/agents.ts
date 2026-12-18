export interface ModelOption {
  id: string;
  name: string;
  note: string;
}

export interface AgentOption {
  id: string;
  name: string;
  command: string;
  supported: boolean;
  effort: boolean;
  install: string;
  note: string;
  models: ModelOption[];
}

export const AGENT_OPTIONS: AgentOption[] = [
  {
    id: "claude",
    name: "Claude Code",
    command: "claude",
    supported: true,
    effort: true,
    install: "npm install -g @anthropic-ai/claude-code",
    note: "",
    models: [
      { id: "default", name: "Default", note: "Uses your Claude Code default (recommended)" },
      { id: "opus", name: "Opus", note: "Strongest, slower" },
      { id: "sonnet", name: "Sonnet", note: "Fast and smart, good default" },
      { id: "haiku", name: "Haiku", note: "Fastest, simple tasks" },
    ],
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    command: "gemini",
    supported: true,
    effort: false,
    install: "npm install -g @google/gemini-cli",
    note: "",
    models: [
      { id: "default", name: "Default", note: "Uses your Gemini CLI default" },
      { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", note: "Strongest" },
      { id: "gemini-2.5-flash", name: "Gemini 2.5 Flash", note: "Fast" },
    ],
  },
  {
    id: "codex",
    name: "Codex CLI",
    command: "codex",
    supported: false,
    effort: false,
    install: "npm install -g @openai/codex",
    note: "Not supported yet. Cairn can't keep it to note tools only.",
    models: [],
  },
  {
    id: "cursor",
    name: "Cursor Agent",
    command: "cursor-agent",
    supported: false,
    effort: false,
    install: "curl https://cursor.com/install -fsS | bash",
    note: "Not supported yet. Cairn can't keep it to note tools only.",
    models: [],
  },
];

export const COMING_KEYS = ["OpenRouter", "DeepSeek", "Custom endpoint"];

export const EFFORTS = [
  { id: "low", name: "Low" },
  { id: "medium", name: "Medium" },
  { id: "high", name: "High" },
];

export function agentOption(id: string): AgentOption {
  return AGENT_OPTIONS.find((agent) => agent.id === id) ?? AGENT_OPTIONS[0];
}

export function modelFor(agentId: string, saved: Record<string, string>): string {
  const models = agentOption(agentId).models;
  return models.some((model) => model.id === saved[agentId]) ? saved[agentId] : "default";
}

export function chipLabel(agentId: string, modelId: string): string {
  const agent = agentOption(agentId);
  const model = agent.models.find((item) => item.id === modelId) ?? agent.models[0];
  return model ? `${agent.name} · ${model.name}` : agent.name;
}
