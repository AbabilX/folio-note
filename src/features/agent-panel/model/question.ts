import type { PermissionRequest, ToolCard } from "./agent-types";

export interface QuestionOption {
  label: string;
  description: string;
}

export interface QuestionItem {
  question: string;
  header: string;
  options: QuestionOption[];
  multiSelect: boolean;
}

export interface QuestionAnswerSummary {
  status: "answered" | "skipped" | "withdrawn";
  entries: { question: string; header: string; answer: string }[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function parseOption(raw: unknown): QuestionOption | null {
  if (!isObject(raw) || typeof raw.label !== "string" || !raw.label.trim()) return null;
  return {
    label: raw.label.trim(),
    description: typeof raw.description === "string" ? raw.description.trim() : "",
  };
}

function parseItem(raw: unknown): QuestionItem | null {
  if (!isObject(raw) || typeof raw.question !== "string" || !raw.question.trim()) return null;
  if (!Array.isArray(raw.options) || raw.options.length === 0) return null;
  const options = raw.options.map(parseOption).filter((item): item is QuestionOption => item !== null);
  if (options.length !== raw.options.length) return null;
  return {
    question: raw.question.trim(),
    header: typeof raw.header === "string" ? raw.header.trim() : "",
    options,
    multiSelect: Boolean(raw.multiSelect),
  };
}

export function parseQuestionRequest(request: PermissionRequest): QuestionItem[] | null {
  if (request.tool.title !== "AskUserQuestion") return null;
  const input = request.tool.input;
  if (!isObject(input) || !Array.isArray(input.questions) || input.questions.length === 0) return null;
  const items = input.questions.map(parseItem).filter((item): item is QuestionItem => item !== null);
  return items.length === input.questions.length ? items : null;
}

export interface QuestionSelection {
  labels: string[];
  other?: string;
}

export function encodeQuestionAnswers(
  answers: Record<string, string>,
  selections?: Record<string, QuestionSelection>,
): string {
  return JSON.stringify(selections ? { answers, selections } : { answers });
}

export function summarizeQuestionAnswer(questions: QuestionItem[], rawAnswer: string): QuestionAnswerSummary | null {
  if (!rawAnswer) return null;
  if (rawAnswer === "withdrawn") return { status: "withdrawn", entries: [] };
  if (rawAnswer === "reject_once") return { status: "skipped", entries: [] };
  try {
    const parsed: unknown = JSON.parse(rawAnswer);
    if (!isObject(parsed) || !isObject(parsed.answers)) return null;
    const answers = parsed.answers;
    const entries = questions
      .map((item) => {
        const value = answers[item.question];
        if (typeof value !== "string" || !value.trim()) return null;
        return { question: item.question, header: item.header, answer: value.trim() };
      })
      .filter((entry): entry is { question: string; header: string; answer: string } => entry !== null);
    return { status: "answered", entries };
  } catch {
    return null;
  }
}

export function isLegacyAskQuestionError(tool: ToolCard): boolean {
  if (tool.title === "Run ask_question" || tool.title === "ask_question") {
    return tool.status === "failed" || tool.status === "declined";
  }
  if (tool.title !== "AskUserQuestion") return false;
  if (tool.status === "failed" && (tool.output ?? "").includes("Folio Note cannot show question forms")) return true;
  return false;
}
