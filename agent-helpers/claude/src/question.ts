import type { PermissionOption } from "./types";

export const BAD_QUESTION =
  "Folio Note shows question forms, but this one was not valid. Send 1 to 4 questions, each with question text and at least one option with a label, then try again.";

const MAX_QUESTIONS = 4;
const MAX_ANSWER_BYTES = 16_384;

export interface QuestionOptionItem {
  label: string;
  description?: string;
}

export interface QuestionItem {
  question: string;
  header?: string;
  options: QuestionOptionItem[];
  multiSelect?: boolean;
}

export interface AskUserQuestionPayload {
  questions: QuestionItem[];
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isOption(value: unknown): value is QuestionOptionItem {
  if (!isObject(value)) return false;
  if (typeof value.label !== "string" || !value.label.trim()) return false;
  if (value.description !== undefined && typeof value.description !== "string") return false;
  return true;
}

function isQuestion(value: unknown): value is QuestionItem {
  if (!isObject(value)) return false;
  if (typeof value.question !== "string" || !value.question.trim()) return false;
  if (value.header !== undefined && typeof value.header !== "string") return false;
  if (value.multiSelect !== undefined && typeof value.multiSelect !== "boolean") return false;
  if (!Array.isArray(value.options) || value.options.length === 0) return false;
  return value.options.every(isOption);
}

export function isQuestionInput(input: unknown): input is AskUserQuestionPayload {
  if (!isObject(input) || !Array.isArray(input.questions)) return false;
  if (input.questions.length === 0 || input.questions.length > MAX_QUESTIONS) return false;
  return input.questions.every(isQuestion);
}

export function readQuestionInput(input: Record<string, unknown>): Record<string, unknown> | null {
  if (isQuestionInput({ ...input })) return input;
  if (typeof input.questions !== "string") return null;
  try {
    const fixed: Record<string, unknown> = { ...input, questions: JSON.parse(input.questions) };
    return isQuestionInput({ ...fixed }) ? fixed : null;
  } catch {
    return null;
  }
}

export function questionOptions(): PermissionOption[] {
  return [
    { id: "answer", name: "Submit", kind: "allow_once" },
    { id: "reject_once", name: "Skip", kind: "reject_once" },
  ];
}

export function parseQuestionAnswers(raw: string): Record<string, string> | null {
  if (!raw || raw === "reject_once" || raw.length > MAX_ANSWER_BYTES) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isObject(parsed) || !isObject(parsed.answers)) return null;
    const answers: Record<string, string> = {};
    for (const [key, value] of Object.entries(parsed.answers)) {
      if (typeof key !== "string" || !key.trim()) return null;
      if (typeof value !== "string" || !value.trim()) return null;
      answers[key] = value.trim();
    }
    return Object.keys(answers).length > 0 ? answers : null;
  } catch {
    return null;
  }
}
