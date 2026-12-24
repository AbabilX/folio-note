import type { PermissionRequest } from "./agent-types";
import { askingVerb } from "./asking-verb";
import { batchChanges, type AskedChange } from "./batch-preview";
import { readableInput } from "./readable-input";
import { inputPreview, toolLabel } from "./steps";

type TitleOf = (id: number) => string | undefined;

export interface PermissionButton {
  id: string;
  name: string;
  tone: "allow" | "deny";
}

export interface PermissionCardModel {
  title: string;
  preview: string;
  changes: AskedChange[];
  more: number;
  buttons: PermissionButton[];
  result: string;
}

function previewText({ tool }: PermissionRequest, titleOf: TitleOf): string {
  if (tool.folio_tool) return readableInput(tool.input, titleOf);
  return inputPreview(tool.input, titleOf) || readableInput(tool.input, titleOf);
}

function resultText(request: PermissionRequest, answer: string): string {
  if (answer === "") return "";
  if (answer === "withdrawn") return "No longer needed";
  return request.options.find((option) => option.id === answer)?.name ?? answer;
}

export function permissionCard(request: PermissionRequest, answer: string, titleOf: TitleOf): PermissionCardModel {
  const buttons = answer
    ? []
    : request.options.map((option): PermissionButton => ({
        id: option.id,
        name: option.name,
        tone: option.kind.startsWith("reject") ? "deny" : "allow",
      }));
  return {
    title: askingVerb(toolLabel(request.tool, titleOf)),
    preview: previewText(request, titleOf),
    ...batchChanges(request.tool.input, titleOf),
    buttons,
    result: resultText(request, answer),
  };
}
