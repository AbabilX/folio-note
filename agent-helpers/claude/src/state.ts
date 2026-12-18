import type { ModelInfo, Query } from "@anthropic-ai/claude-agent-sdk";
import { Inbox } from "./inbox";
import type { Choices } from "./options";
import type { HelperStart, SlashCommand } from "./types";

export type Turn = { started: number; steps: number; interrupted: boolean };

export const state = {
  start: null as HelperStart | null,
  query: null as Query | null,
  inbox: new Inbox(),
  models: [] as ModelInfo[],
  choices: { model: "", effort: "", mode: "default" } as Choices,
  sessionId: null as string | null,
  commands: [] as SlashCommand[],
  allowWrites: false,
  writeTools: new Set<string>(),
  turn: null as Turn | null,
  tools: new Map<string, { name: string; input: unknown }>(),
  streamed: new Set<string>(),
  currentMessage: "",
  pending: new Map<string, (optionId: string) => void>(),
};
