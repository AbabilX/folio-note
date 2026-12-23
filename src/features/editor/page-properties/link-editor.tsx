import { useState } from "react";
import { TEXT_SUGGESTIONS_OFF } from "../text-suggestions/no-text-suggestions";
import { toWebLink } from "./link-value";

interface LinkEditorProps {
  url: string | null;
  onSave: (url: string) => void;
  onDone: () => void;
}

export function LinkEditor({ url, onSave, onDone }: LinkEditorProps) {
  const [draft, setDraft] = useState(url ?? "");
  const [refused, setRefused] = useState(false);

  function finish(next: string) {
    onSave(next);
    onDone();
  }

  function submit() {
    if (!draft.trim()) return finish("");
    const link = toWebLink(draft);
    if (link) return finish(link);
    setRefused(true);
  }

  return (
    <>
      <input
        {...TEXT_SUGGESTIONS_OFF}
        className="prop-input"
        aria-label="Web address"
        placeholder="https://"
        data-autofocus
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setRefused(false);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
          event.preventDefault();
          submit();
        }}
      />
      {refused && (
        <div className="prop-refused" role="alert">
          Enter a web address (http or https).
        </div>
      )}
      <button type="button" className="pm-row" onClick={submit}>
        Save link
      </button>
      {url && (
        <button type="button" className="pm-row prop-remove" onClick={() => finish("")}>
          Remove link
        </button>
      )}
    </>
  );
}
