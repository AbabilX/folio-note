export interface FriendlyError {
  summary: string;
  details: string;
}

const RULES: [RegExp, string][] = [
  [/input schema|is required|invalid_type|InputValidationError|expected (a |an )?(string|number|object|array)/i, "The agent sent this step incomplete details. It usually retries on its own."],
  [/revision|has changed|changed since/i, "The page changed while the agent was working. It needs to read it again."],
  [/not found|no such|does not exist/i, "The agent could not find that item."],
  [/locked/i, "That page is locked, so it was not changed."],
  [/timed? ?out|timeout/i, "This step took too long and stopped."],
];

const TECHNICAL = /error|exception|[{}<>_]|::|\bat \S+:\d+/i;
const PLAIN_LIMIT = 120;

export function friendlyError(raw: string, fallback = "This step did not work."): FriendlyError {
  const text = raw.trim();
  if (!text) return { summary: "", details: "" };
  const rule = RULES.find(([pattern]) => pattern.test(text));
  if (rule) return { summary: rule[1], details: text };
  if (text.length <= PLAIN_LIMIT && !TECHNICAL.test(text)) return { summary: text, details: "" };
  return { summary: fallback, details: text };
}
