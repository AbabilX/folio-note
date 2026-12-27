import { useEffect } from "react";
import { switchAgent } from "../../model/session-lifecycle";
import { ChatGptView } from "./chatgpt-view";
import { ModelList } from "./model-list";
import { chooseChatGptModel, manageUsage, signInToChatGpt, signOutOfChatGpt } from "./model/chatgpt-actions";
import { chatGptApi } from "./model/chatgpt-api";
import { useChatGptStore } from "./model/chatgpt-store";
import { CHATGPT_ID } from "./model/chatgpt-text";
import "../setup.css";
import "../openrouter/openrouter.css";
import "./chatgpt.css";

export { PlanLine } from "./plan-line";
export { UsageLimitCard } from "./usage-limit-card";
export { ChatGptWelcome } from "./welcome";

export const useChatGptSignedIn = () => useChatGptStore((state) => state.status?.state === "signed_in");

interface ChatGptCardProps {
  active?: boolean;
  onSelect?: () => void;
}

export function ChatGptCard({ active = false, onSelect }: ChatGptCardProps) {
  const { status, step, problem, load } = useChatGptStore();

  useEffect(() => {
    void load();
  }, [load]);

  if (!status) return null;
  const ready = status.state === "signed_in";

  return (
    <div className={`ap-setup-card${active ? " ap-setup-card-active" : ""}`}>
      <ChatGptView
        status={status}
        step={step}
        problem={problem}
        onSignIn={(another) => void signInToChatGpt(another)}
        onOpenAgain={() => void chatGptApi.openAgain()}
        onCancel={() => void chatGptApi.cancel()}
        onSignOut={() => void signOutOfChatGpt()}
        onManageUsage={manageUsage}
      />
      {ready && step === "idle" && <ModelList key={status.email} current={status.model} onChoose={chooseChatGptModel} onProblem={load} />}
      {ready && !active && (
        <div className="ap-setup-actions">
          <button type="button" className="ap-setup-btn" onClick={() => { void switchAgent(CHATGPT_ID); onSelect?.(); }}>
            Use ChatGPT
          </button>
        </div>
      )}
    </div>
  );
}
