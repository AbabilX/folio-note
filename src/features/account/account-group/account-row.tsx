import type { ReactNode } from "react";
import { LiquidFill } from "../../../components/liquid-fill";
import type { AccountStatus } from "../model/account-api";
import { AccountFace } from "./account-face";
import "./account-row.css";

export interface AccountRowProps {
  status: AccountStatus;
  step: "idle" | "waiting";
  problem: string | null;
  onSignIn: () => void;
  onOpenAgain: () => void;
  onCancel: () => void;
  onSignOut: () => void;
  onForget: () => void;
}

export function AccountRow({ status, step, problem, onSignIn, onOpenAgain, onCancel, onSignOut, onForget }: AccountRowProps) {
  if (step === "waiting") {
    return (
      <Line lead={<LiquidFill label="Waiting for your browser" />} label="Finish in your browser" text="Sign in on ababilx.com, then come back here.">
        <button type="button" className="st-button" onClick={onOpenAgain}>
          Open again
        </button>
        <button type="button" className="st-button" onClick={onCancel}>
          Cancel
        </button>
      </Line>
    );
  }

  if (status.state === "signed_in") {
    return (
      <Line lead={<AccountFace status={status} />} label={status.name || "AbabilX account"} text={status.username && `@${status.username}`}>
        <button type="button" className="st-button" onClick={onSignOut}>
          Sign out
        </button>
      </Line>
    );
  }

  const ended = status.state === "ended";
  const text = ended ? "This sign-in has ended. All your notes are still here." : "Optional. The same account as AbabilX Talk and Wallet.";
  return (
    <Line
      lead={ended ? <AccountFace status={status} /> : <img className="account-icon" src="/app-icon.png" alt="" draggable={false} />}
      label={ended ? "Sign in again" : "Sign in with AbabilX"}
      text={problem ?? text}
      isProblem={problem !== null}
    >
      <button type="button" className="st-button account-main-button" onClick={onSignIn}>
        {problem ? "Try again" : "Sign in"}
      </button>
      {ended && (
        <button type="button" className="st-button" onClick={onForget}>
          Remove
        </button>
      )}
    </Line>
  );
}

interface LineProps {
  lead: ReactNode;
  label: string;
  text: string;
  isProblem?: boolean;
  children: ReactNode;
}

function Line({ lead, label, text, isProblem = false, children }: LineProps) {
  return (
    <div className="st-row">
      {lead}
      <div className="st-row-text">
        <div className="st-row-label account-name">{label}</div>
        {text && (
          <div className={`st-row-description${isProblem ? " account-problem" : ""}`} role={isProblem ? "alert" : undefined}>
            {text}
          </div>
        )}
      </div>
      <div className="st-row-control st-button-row">{children}</div>
    </div>
  );
}
