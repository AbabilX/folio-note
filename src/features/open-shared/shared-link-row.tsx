import { useEffect, useState } from "react";
import { Row } from "../settings/rows/row";
import { shareApi } from "../share/model/share-api";
import { useOpenSharedStore } from "./open-shared-store";
import "./open-shared.css";

/** Settings → Data → Import: paste a link to a shared note. */
export function SharedLinkRow() {
  const [canOpen, setCanOpen] = useState(false);
  const [link, setLink] = useState("");
  const isBusy = useOpenSharedStore((state) => state.step !== "closed");

  useEffect(() => {
    shareApi.ready().then((ready) => setCanOpen(ready.open)).catch(() => setCanOpen(false));
  }, []);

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
