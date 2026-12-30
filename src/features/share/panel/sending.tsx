import { LiquidFill } from "../../../components/liquid-fill";

interface SendingProps {
  progress: number | undefined;
  isFolder?: boolean;
  onCancel: () => void;
}

export function Sending({ progress, isFolder, onCancel }: SendingProps) {
  const kind = isFolder ? "folder" : "page";

  return (
    <div className="share-waiting">
      <LiquidFill size="lg" label={`Sending the ${kind}`} value={progress} />
      <p className="share-text" role="status">{progress === undefined ? `Getting the ${kind} ready…` : `Sending… ${Math.round(progress * 100)}%`}</p>
      <button type="button" className="cd-button" autoFocus onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}
