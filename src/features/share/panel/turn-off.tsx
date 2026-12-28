import { useState } from "react";

/** Asks once more, because people may have the link already. */
export function TurnOff({ disabled, onTurnOff }: { disabled: boolean; onTurnOff: () => void }) {
  const [isAsking, setIsAsking] = useState(false);

  if (!isAsking) {
    return (
      <button type="button" className="cd-button share-turn-off" disabled={disabled} onClick={() => setIsAsking(true)}>
        Turn off link
      </button>
    );
  }
  return (
    <>
      <span className="share-text">The link stops working at once.</span>
      <button type="button" className="cd-button cd-button-danger" disabled={disabled} onClick={onTurnOff}>
        Turn off
      </button>
      <button type="button" className="cd-button" autoFocus onClick={() => setIsAsking(false)}>
        Keep it
      </button>
    </>
  );
}
