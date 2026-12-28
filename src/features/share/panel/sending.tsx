import { LiquidFill } from "../../../components/liquid-fill";

export function Sending({ progress, onCancel }: { progress: number | undefined; onCancel: () => void }) {
  return (
    <div className="share-waiting">
      <LiquidFill size="lg" label="Sending the page" value={progress} />
      <p className="share-text" role="status">{progress === undefined ? "Getting the page ready…" : `Sending… ${Math.round(progress * 100)}%`}</p>
      <button type="button" className="cd-button" autoFocus onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
