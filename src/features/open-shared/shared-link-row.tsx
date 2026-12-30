import { useState } from "react";
import { Row } from "../settings/rows/row";
import { useOpenSharedStore } from "./open-shared-store";
import { useCanOpenShared } from "./use-can-open";
import "./open-shared.css";

/** Settings → Data → Import: paste a link to a shared note. */
export function SharedLinkRow() {
  const canOpen = useCanOpenShared();
  const [link, setLink] = useState("");
  const isBusy = useOpenSharedStore((state) => state.step !== "closed");

  if (!canOpen) return null;

  function open() {
    if (!link.trim() || isBusy) return;
    void useOpenSharedStore.getState().look(link);
    setLink("");
  }

  return (
    <Row label="Open a shared link" description="A note that somebody shared from Folio Note. You see what it is before it is saved.">
      <form className="st-button-row" onSubmit={(event) => { event.preventDefault(); open(); }}>
        <input className="open-link-input" aria-label="Shared link" placeholder="https://docs.ababilx.com/…" spellCheck={false} value={link} onChange={(event) => setLink(event.target.value)} />
        <button type="submit" className="st-button" disabled={!link.trim() || isBusy}>
          Open
        </button>
      </form>
    </Row>
  );
}
