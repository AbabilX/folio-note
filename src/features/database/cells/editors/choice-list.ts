import type { ReactNode } from "react";
import { textKey } from "../../model/text-key";

export interface Choice {
  key: string;
  label: string;
  chip: ReactNode;
}

const cleanKey = (text: string) => textKey(text.trim());

export function filterChoices(choices: Choice[], query: string): Choice[] {
  const wanted = cleanKey(query);
  return wanted ? choices.filter((choice) => textKey(choice.label).includes(wanted)) : choices;
}

export function canCreateChoice(choices: Choice[], query: string): boolean {
  const wanted = cleanKey(query);
  return wanted !== "" && !choices.some((choice) => cleanKey(choice.label) === wanted);
}

export function startIndex(choices: Choice[], chosen: string[], many: boolean, query: string): number {
  if (query.trim()) return 0;
  if (many) return -1;
  return Math.max(0, choices.findIndex((choice) => chosen.includes(choice.key)));
}
