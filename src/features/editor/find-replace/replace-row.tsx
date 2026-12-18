import type { Editor } from "@tiptap/react";
import { useState, type KeyboardEvent } from "react";
import { useToastStore } from "../../../stores/toast-store";
import { replaceAllMatches, replaceCurrentMatch } from "./find-commands";

interface ReplaceRowProps {
  editor: Editor;
  total: number;
  editable: boolean;
}

export function ReplaceRow({ editor, total, editable }: ReplaceRowProps) {
  const [replacement, setReplacement] = useState("");
  const canReplace = editable && total > 0;

  function replaceAll() {
    const count = replaceAllMatches(editor, replacement);
    if (count > 0) useToastStore.getState().show(`Replaced ${count} ${count === 1 ? "match" : "matches"}`);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
    event.preventDefault();
    if (canReplace) replaceCurrentMatch(editor, replacement);
  }

  return (
    <div className="find-row">
      <span className="find-row-spacer" />
      <input
        className="find-input"
        placeholder={editable ? "Replace with" : "This page is locked"}
        spellCheck={false}
        disabled={!editable}
        value={replacement}
        onChange={(event) => setReplacement(event.target.value)}
        onKeyDown={onKeyDown}
      />
      <button type="button" className="find-text-button" disabled={!canReplace} onClick={() => replaceCurrentMatch(editor, replacement)}>
        Replace
      </button>
      <button type="button" className="find-text-button" disabled={!canReplace} onClick={replaceAll}>
        All
      </button>
    </div>
  );
}
