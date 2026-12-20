export const CODE_BLOCK_MESSAGE = "AI edit is not available inside code blocks";

export interface OpenContext {
  editable: boolean;
  focused: boolean;
  inCodeBlock: boolean;
}

export type OpenDecision = { kind: "open" } | { kind: "ignore" } | { kind: "explain"; message: string };

export function openCheck(context: OpenContext): OpenDecision {
  if (!context.editable || !context.focused) return { kind: "ignore" };
  if (context.inCodeBlock) return { kind: "explain", message: CODE_BLOCK_MESSAGE };
  return { kind: "open" };
}
