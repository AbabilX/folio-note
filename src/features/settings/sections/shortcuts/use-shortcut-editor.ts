import { useEffect, useState } from "react";
import type { ShortcutActionId } from "../../../../lib/shortcuts/actions";
import { effectiveBindings, findConflict } from "../../../../lib/shortcuts/bindings";
import { reservedReason } from "../../../../lib/shortcuts/reserved";
import type { RecordingResult } from "../../../../lib/shortcuts/recording";
import { useShortcutsStore } from "../../../../stores/shortcuts-store";
import { useComboRecorder } from "./use-combo-recorder";

export type EditorNotice =
  | { id: ShortcutActionId; kind: "refused"; message: string }
  | { id: ShortcutActionId; kind: "conflict"; combo: string; otherId: ShortcutActionId };

export function useShortcutEditor() {
  const [editingId, setEditingId] = useState<ShortcutActionId | null>(null);
  const [notice, setNotice] = useState<EditorNotice | null>(null);
  const { setCombo, disable, setRecording } = useShortcutsStore.getState();

  useEffect(() => {
    setRecording(editingId !== null);
    return () => setRecording(false);
  }, [editingId, setRecording]);

  function start(id: ShortcutActionId) {
    setNotice(null);
    setEditingId(id);
  }

  function cancel() {
    setNotice(null);
    setEditingId(null);
  }

  function chooseCombo(id: ShortcutActionId, combo: string) {
    const reason = reservedReason(combo, id);
    if (reason) return setNotice({ id, kind: "refused", message: `That shortcut is reserved. ${reason}` });
    const bindings = effectiveBindings(useShortcutsStore.getState().overrides);
    const otherId = findConflict(combo, id, bindings);
    setEditingId(null);
    if (otherId) return setNotice({ id, kind: "conflict", combo, otherId });
    setNotice(null);
    setCombo(id, combo);
  }

  function handleResult(result: RecordingResult) {
    if (!editingId || result.kind === "wait") return;
    if (result.kind === "cancel") return cancel();
    if (result.kind === "clear") return disable(editingId), cancel();
    if (result.kind === "invalid") return setNotice({ id: editingId, kind: "refused", message: result.reason });
    chooseCombo(editingId, result.combo);
  }

  function replace() {
    if (notice?.kind !== "conflict") return;
    disable(notice.otherId);
    setCombo(notice.id, notice.combo);
    setNotice(null);
  }

  useComboRecorder(editingId !== null, handleResult);

  return { editingId, notice, start, cancel, replace, dismiss: () => setNotice(null) };
}
