import type { ModelInfo, Query } from "@anthropic-ai/claude-agent-sdk";
import { Inbox } from "./inbox";
import type { Choices } from "./options";
import type { AccessMode, HelperStart, SlashCommand } from "./types";

export type Turn = { started: number; steps: number; interrupted: boolean };

export const state = {
  start: null as HelperStart | null,
  query: null as Query | null,
  inbox: new Inbox(),
  models: [] as ModelInfo[],
  choices: { model: "", effort: "" } as Choices,
  accessMode: "manual" as AccessMode,
  modeBeforePlan: "manual" as AccessMode,
  alwaysAllowed: new Set<string>(),
  sessionId: null as string | null,
  commands: [] as SlashCommand[],
  turn: null as Turn | null,
  tools: new Map<string, { name: string; input: unknown }>(),
  streamed: new Set<string>(),
  currentMessage: "",
  lastEntry: null as string | null,
  pending: new Map<string, (optionId: string) => void>(),
};
