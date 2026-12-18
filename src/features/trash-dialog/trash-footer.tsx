import { useState } from "react";

interface TrashFooterProps {
  count: number;
  onEmpty: () => void;
}

export function TrashFooter({ count, onEmpty }: TrashFooterProps) {
  const [confirming, setConfirming] = useState(false);

  if (confirming) {
    return (
      <>
        <span className="cd-footer-note">Delete {count} {count === 1 ? "item" : "items"} forever?</span>
        <button className="cd-button" onClick={() => setConfirming(false)}>Cancel</button>
        <button className="cd-button cd-button-danger" autoFocus onClick={onEmpty}>Empty trash</button>
      </>
    );
  }

  return (
    <>
      <span className="cd-footer-note">Items are deleted for good after 30 days</span>
      <button className="cd-button" disabled={count === 0} onClick={() => setConfirming(true)}>Empty trash</button>
    </>
  );
}
