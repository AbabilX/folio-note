import { HugeiconsIcon } from "@hugeicons/react";
import { ChatGptIcon } from "@hugeicons/core-free-icons";
import { CenterDialog } from "../../../../components/center-dialog";
import { useToastStore } from "../../../../stores/toast-store";
import { useChatGptStore } from "./model/chatgpt-store";
import "../setup.css";
import "./chatgpt.css";

/** Shown once, after the first sign-in on this computer. */
export function ChatGptWelcome() {
  const { status, welcomeSeen } = useChatGptStore();
  const close = () => void welcomeSeen().catch((error) => useToastStore.getState().show(String(error)));

  return (
    <CenterDialog open={status?.show_welcome ?? false} onClose={close} title="ChatGPT" width={380}>
      <div className="gpt-welcome">
        <HugeiconsIcon icon={ChatGptIcon} size={36} strokeWidth={1.5} />
        <h3>You're using your ChatGPT plan</h3>
        <p>Requests you make with the ChatGPT agent in Folio Note use your ChatGPT plan. You can manage usage in your ChatGPT settings.</p>
        <button type="button" autoFocus className="ap-setup-btn ap-setup-btn-primary ap-setup-btn-lg" onClick={close}>
          Got it
        </button>
      </div>
    </CenterDialog>
  );
}
