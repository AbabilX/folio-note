import type { FieldOption, OptionColor } from "../../../lib/types";
import { cleanName } from "./clean-text";
import { textKey } from "./text-key";

export const OPTION_COLORS: OptionColor[] = ["blue", "green", "yellow", "orange", "red", "purple", "brown", "gray"];
export const MOST_OPTIONS = 100;
export const OPTION_NAME_LIMIT = 40;

export function findOption(options: FieldOption[], name: string): FieldOption | undefined {
  const wanted = textKey(cleanName(name, OPTION_NAME_LIMIT));
  return options.find((option) => textKey(option.name) === wanted);
}

function nextColor(options: FieldOption[]): OptionColor {
  const unused = OPTION_COLORS.find((color) => !options.some((option) => option.color === color));
  return unused ?? OPTION_COLORS[options.length % OPTION_COLORS.length];
}

const nowInSeconds = () => Math.floor(Date.now() / 1000);

export function addOption(options: FieldOption[], typed: string, now = nowInSeconds()): { options: FieldOption[]; added: FieldOption } | null {
  const name = cleanName(typed, OPTION_NAME_LIMIT);
  if (!name || options.length >= MOST_OPTIONS || findOption(options, name)) return null;
  const id = Math.max(now, ...options.map((option) => option.id + 1));
  const added = { id, name, color: nextColor(options) };
  return { options: [...options, added], added };
}

export function changeOption(options: FieldOption[], id: number, change: Partial<Omit<FieldOption, "id">>): FieldOption[] | null {
  const name = change.name === undefined ? undefined : cleanName(change.name, OPTION_NAME_LIMIT);
  if (name === "") return null;
  if (name !== undefined && (findOption(options, name)?.id ?? id) !== id) return null;
  const clean = name === undefined ? change : { ...change, name };
  return options.map((option) => (option.id === id ? { ...option, ...clean } : option));
}

export function removeOption(options: FieldOption[], id: number): FieldOption[] {
  return options.filter((option) => option.id !== id);
}
