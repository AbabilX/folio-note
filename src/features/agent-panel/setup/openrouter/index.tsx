import { useEffect, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Alert02Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import type { SetupIssue } from "../../model/agent-types";
import { switchAgent } from "../../model/session-lifecycle";
import { KeyRow } from "./key-row";
import { ModelList } from "./model-list";
import { chooseOpenRouterModel, OPENROUTER_ID, removeOpenRouterKey, saveOpenRouterKey } from "./model/openrouter-actions";
import { openRouterApi } from "./model/openrouter-api";
import { keyCheckText, type OpenRouterStatus } from "./model/openrouter-view";
import "../setup.css";
import "./openrouter.css";

interface OpenRouterCardProps {
  active?: boolean;
  issue?: SetupIssue | null;
  onSelect?: () => void;
}

type Feedback = { tone: "ok" | "error"; text: string } | null;

const EMPTY: OpenRouterStatus = { set: false, last4: "", model: "" };

export function OpenRouterCard({ active = false, issue, onSelect }: OpenRouterCardProps) {
  const [status, setStatus] = useState<OpenRouterStatus>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    openRouterApi.status().then(setStatus).catch(() => undefined);
  }, []);

  async function run(work: () => Promise<OpenRouterStatus | void>, okText?: string) {
    setBusy(true);
    setFeedback(null);
    try {
      const next = await work();
      if (next) setStatus(next);
      if (okText) setFeedback({ tone: "ok", text: okText });
    } catch (error) {
      setFeedback({ tone: "error", text: String(error) });
    }
    setBusy(false);
  }

  async function test(key?: string) {
    setBusy(true);
    setFeedback(null);
    try {
      setFeedback({ tone: "ok", text: keyCheckText(await openRouterApi.testKey(key)) });
    } catch (error) {
      setFeedback({ tone: "error", text: String(error) });
    }
    setBusy(false);
  }

  return (
    <div className={`ap-setup-card${active ? " ap-setup-card-active" : ""}`}>
      <div className="ap-setup-head">
        <div className="ap-setup-title-wrap">
          <span className="ap-setup-name">OpenRouter</span>
        </div>
        <span className={`ap-setup-badge ap-setup-badge-${status.set ? "ready" : "warn"}`}>
          {status.set && <HugeiconsIcon icon={Tick02Icon} size={12} strokeWidth={2.2} />}
          {status.set ? "Ready" : "Add key"}
        </span>
      </div>
      <p className="ap-setup-hint">
        Use Claude, GPT, Gemini and many more with your own key from openrouter.ai/keys. Your messages and the notes the agent reads go to OpenRouter and the model's provider. The key stays in a private file on this Mac, never in your notes or backups.
      </p>
      {issue && !feedback && (
        <div className="ap-setup-problem" role="alert">
          <HugeiconsIcon icon={Alert02Icon} size={14} strokeWidth={1.8} />
          <span>{issue.message}</span>
        </div>
      )}
      <KeyRow
        status={status}
        busy={busy}
        onSave={(key) => void run(() => saveOpenRouterKey(key), "Key saved")}
        onTest={(key) => void test(key)}
        onRemove={() => void run(removeOpenRouterKey, "Key removed")}
      />
      {feedback && (
        <div className={feedback.tone === "error" ? "ap-setup-problem" : "or-feedback"} role={feedback.tone === "error" ? "alert" : "status"}>
          <HugeiconsIcon icon={feedback.tone === "error" ? Alert02Icon : Tick02Icon} size={14} strokeWidth={1.8} />
          <span>{feedback.text}</span>
        </div>
      )}
      {status.set && <ModelList current={status.model} busy={busy} onChoose={(model) => void run(() => chooseOpenRouterModel(model))} />}
      {status.set && !active && (
        <div className="ap-setup-actions">
          <button type="button" className="ap-setup-btn" onClick={() => { void switchAgent(OPENROUTER_ID); onSelect?.(); }}>
            Use OpenRouter
          </button>
        </div>
      )}
    </div>
  );
}
