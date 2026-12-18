import { CenterDialog } from "../../../components/center-dialog";

interface BypassConfirmProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function BypassConfirm({ open, onCancel, onConfirm }: BypassConfirmProps) {
  return (
    <CenterDialog
      open={open}
      onClose={onCancel}
      title="Bypass permissions"
      width={420}
      footer={
        <>
          <span className="cd-footer-note" />
          <button className="cd-button" onClick={onCancel}>
            Cancel
          </button>
          <button className="cd-button cd-button-danger" autoFocus onClick={onConfirm}>
            Turn on
          </button>
        </>
      }
    >
      <p className="ap-bypass-text">Bypass permissions lets the agent run any command on your Mac without asking. Turn on?</p>
    </CenterDialog>
  );
}
