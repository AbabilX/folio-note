import type { PermissionRequest } from "./agent-types";
import { inputPreview, toolLabel } from "./steps";

export interface PermissionButton {
  id: string;
  name: string;
  tone: "allow" | "deny";
}

export interface PermissionCardModel {
  title: string;
  preview: string;
  buttons: PermissionButton[];
  result: string;
}

const PREVIEW_LIMIT = 120;

function jsonPreview(input: unknown): string {
  if (input === undefined) return "";
  const text = typeof input === "string" ? input : JSON.stringify(input);
  return text.length > PREVIEW_LIMIT ? `${text.slice(0, PREVIEW_LIMIT)}…` : text;
}

function resultText(request: PermissionRequest, answer: string): string {
  if (answer === "") return "";
  if (answer === "withdrawn") return "No longer needed";
  return request.options.find((option) => option.id === answer)?.name ?? answer;
}

export function permissionCard(request: PermissionRequest, answer: string, titleOf: (id: number) => string | undefined): PermissionCardModel {
  const buttons = answer
    ? []
    : request.options.map((option): PermissionButton => ({
        id: option.id,
        name: option.name,
        tone: option.kind.startsWith("reject") ? "deny" : "allow",
      }));
  return {
    title: toolLabel(request.tool, titleOf),
    preview: inputPreview(request.tool.input, titleOf) || jsonPreview(request.tool.input),
    buttons,
    result: resultText(request, answer),
  };
}
