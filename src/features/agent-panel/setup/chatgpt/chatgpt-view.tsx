import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, ChatGptIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { LiquidFill } from "../../../../components/liquid-fill";
import type { ChatGptStatus } from "./model/chatgpt-api";

export interface ChatGptViewProps {
  status: ChatGptStatus;
  step: "idle" | "waiting";
  problem: string | null;
  onSignIn: (another: boolean) => void;
  onOpenAgain: () => void;
  onCancel: () => void;
  onSignOut: () => void;
  onManageUsage: () => void;
}

const ENDED = "Your ChatGPT sign-in has ended. Sign in again to go on.";

export function ChatGptView(props: ChatGptViewProps) {
  const { status, step, problem } = props;
  const ready = status.state === "signed_in";
  return (
    <>
      <div className="ap-setup-head">
        <div className="ap-setup-title-wrap">
          <span className="ap-setup-name">ChatGPT</span>
        </div>
        <span className={`ap-setup-badge ap-setup-badge-${ready ? "ready" : "muted"}`}>
          {ready && <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.2} />}
          {ready ? "Ready" : "Sign in"}
        </span>
      </div>
      {status.state === "ended" && <p className="ap-setup-hint gpt-ended">{ENDED}</p>}
      <p className="ap-setup-hint">
        Use your own ChatGPT Plus or Pro plan here. Your messages and the notes the agent reads are sent to OpenAI, and usage counts towards your ChatGPT plan. The sign-in stays in a private file on this computer, never in your notes or backups.
      </p>
      {step === "idle" && problem && (
        <div className="ap-setup-problem" role="alert">
          <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.8} />
          <span>{problem}</span>
        </div>
      )}
      {step === "waiting" ? <Waiting {...props} /> : ready ? <SignedIn {...props} /> : <SignedOut {...props} />}
    </>
  );
}

function Waiting({ onOpenAgain, onCancel }: ChatGptViewProps) {
  return (
    <div className="ap-key-bar">
      <span className="ap-key-saved">
        <LiquidFill size="xs" label="Waiting for your browser" />
        Finish in your browser, then come back here.
      </span>
      <button type="button" className="ap-setup-btn" onClick={onOpenAgain}>
        Open again
      </button>
      <button type="button" className="ap-setup-btn" onClick={onCancel}>
        Cancel
      </button>
    </div>
  );
}

function SignedIn({ status, onManageUsage, onSignOut }: ChatGptViewProps) {
  return (
    <div className="ap-key-bar">
      <span className="ap-key-saved gpt-email">{status.email || "Signed in"}</span>
      <button type="button" className="ap-setup-btn" onClick={onManageUsage}>
        Manage usage
      </button>
      <button type="button" className="ap-setup-btn ap-setup-btn-danger" onClick={onSignOut}>
        Sign out
      </button>
    </div>
  );
}

function SignedOut({ status, onSignIn }: ChatGptViewProps) {
  return (
    <>
      <div className="ap-setup-actions">
        <button type="button" className="gpt-continue" onClick={() => onSignIn(false)}>
          <HugeiconsIcon icon={ChatGptIcon} size={16} strokeWidth={1.8} />
          Continue with ChatGPT
        </button>
        {status.email && (
          <button type="button" className="ap-setup-link" onClick={() => onSignIn(true)}>
            Use a different account
          </button>
        )}
      </div>
      {status.email && <p className="ap-setup-hint gpt-email">Last used: {status.email}</p>}
    </>
  );
}
