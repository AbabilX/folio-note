import type { KeyEventLike } from "./key-event";

export interface ParsedCombo {
  mod: boolean;
  ctrl: boolean;
  alt: boolean;
  shift: boolean;
  key: string;
}

const PUNCTUATION_BY_CODE: Record<string, string> = {
  Comma: ",",
  Period: ".",
  Slash: "/",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  BracketLeft: "[",
  BracketRight: "]",
  Minus: "-",
  Equal: "=",
  Backquote: "`",
};

const NAMED_KEYS = [
  "Enter", "Tab", "Space", "Backspace", "Delete", "Home", "End", "PageUp", "PageDown",
  "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight",
];

const FUNCTION_KEY = /^F([1-9]|1[0-2])$/;
const LETTER_OR_DIGIT = /^[A-Z0-9]$/;

function isKnownKey(key: string) {
  return LETTER_OR_DIGIT.test(key) || FUNCTION_KEY.test(key) || NAMED_KEYS.includes(key) || Object.values(PUNCTUATION_BY_CODE).includes(key);
}

function canonicalKey(text: string) {
  const upper = text.length === 1 ? text.toUpperCase() : text;
  const named = NAMED_KEYS.find((name) => name.toLowerCase() === text.toLowerCase());
  return named ?? upper.replace(/^f(\d+)$/i, "F$1");
}

export function parseCombo(text: string): ParsedCombo | null {
  const parts = text.split("+");
  const key = canonicalKey(parts[parts.length - 1]);
  if (!isKnownKey(key)) return null;
  const names = parts.slice(0, -1).map((part) => part.toLowerCase());
  if (names.some((name) => !["mod", "ctrl", "alt", "shift"].includes(name))) return null;
  const combo = { mod: names.includes("mod"), ctrl: names.includes("ctrl"), alt: names.includes("alt"), shift: names.includes("shift"), key };
  const hasCommand = combo.mod || combo.ctrl || combo.alt;
  return hasCommand || FUNCTION_KEY.test(key) ? combo : null;
}

export function serializeCombo(combo: ParsedCombo): string {
  const modifiers = [combo.mod && "Mod", combo.ctrl && "Ctrl", combo.alt && "Alt", combo.shift && "Shift"];
  return [...modifiers.filter(Boolean), combo.key].join("+");
}

export function normalizeCombo(text: string): string | null {
  const combo = parseCombo(text);
  return combo ? serializeCombo(combo) : null;
}

export function keyTokenFromEvent(event: Pick<KeyEventLike, "key" | "code">): string | null {
  const letter = /^Key([A-Z])$/.exec(event.code);
  if (letter) return letter[1];
  const digit = /^Digit(\d)$/.exec(event.code);
  if (digit) return digit[1];
  if (PUNCTUATION_BY_CODE[event.code]) return PUNCTUATION_BY_CODE[event.code];
  const named = event.key === " " ? "Space" : event.key;
  return NAMED_KEYS.includes(named) || FUNCTION_KEY.test(named) ? named : null;
}

function eventModifiers(event: KeyEventLike, mac: boolean) {
  if (mac) return { mod: event.metaKey, ctrl: event.ctrlKey, alt: event.altKey, shift: event.shiftKey };
  return { mod: event.ctrlKey, ctrl: false, alt: event.altKey, shift: event.shiftKey };
}

export function comboFromEvent(event: KeyEventLike, mac: boolean): string | null {
  if (!mac && event.metaKey) return null;
  const key = keyTokenFromEvent(event);
  if (!key) return null;
  return normalizeCombo(serializeCombo({ ...eventModifiers(event, mac), key }));
}

export function matchesCombo(event: KeyEventLike, comboText: string, mac: boolean): boolean {
  const combo = parseCombo(comboText);
  if (!combo || (!mac && event.metaKey)) return false;
  const modifiers = eventModifiers(event, mac);
  const same = (["mod", "ctrl", "alt", "shift"] as const).every((name) => modifiers[name] === combo[name]);
  return same && keyTokenFromEvent(event) === combo.key;
}
