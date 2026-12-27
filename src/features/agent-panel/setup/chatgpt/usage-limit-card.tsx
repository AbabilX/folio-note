import { HugeiconsIcon } from "@hugeicons/react";
import { ChatGptIcon } from "@hugeicons/core-free-icons";
import { manageUsage } from "./model/chatgpt-actions";
import "../setup.css";
import "./chatgpt.css";

export function UsageLimitCard({ message }: { message: string }) {
  return (
    <div className="ap-setup-card" role="alert">
      <div className="ap-setup-title-wrap gpt-title">
        <HugeiconsIcon icon={ChatGptIcon} size={15} strokeWidth={1.7} />
        <span className="ap-setup-name">ChatGPT</span>
      </div>
      <strong className="gpt-limit">Usage limit reached</strong>
      <p className="ap-setup-hint">{message} You can look at both in your ChatGPT settings.</p>
      <div className="ap-setup-actions">
        <button type="button" className="ap-setup-btn ap-setup-btn-primary" onClick={manageUsage}>
          Manage usage
        </button>
      </div>
    </div>
  );
}
