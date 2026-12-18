import { comboFromEvent } from "./combo";
import type { KeyEventLike } from "./key-event";

export type RecordingResult =
  | { kind: "cancel" }
  | { kind: "clear" }
  | { kind: "wait" }
  | { kind: "invalid"; reason: string }
  | { kind: "combo"; combo: string };

const MODIFIER_KEYS = ["Meta", "Control", "Alt", "Shift", "AltGraph", "CapsLock", "Fn"];

export function interpretRecording(event: KeyEventLike, mac: boolean): RecordingResult {
  const bare = !event.metaKey && !event.ctrlKey && !event.altKey && !event.shiftKey;
  if (MODIFIER_KEYS.includes(event.key)) return { kind: "wait" };
  if (bare && event.key === "Escape") return { kind: "cancel" };
  if (bare && (event.key === "Backspace" || event.key === "Delete")) return { kind: "clear" };
  const combo = comboFromEvent(event, mac);
  if (combo) return { kind: "combo", combo };
  const hasCommand = event.metaKey || event.ctrlKey || event.altKey;
  return { kind: "invalid", reason: hasCommand ? "That key can't be used." : "Hold ⌘, Ctrl or Alt together with a key." };
}
