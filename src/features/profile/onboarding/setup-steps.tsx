import { useState, type FormEvent } from "react";
import { LiquidFill } from "../../../components/liquid-fill";
import { AccountGroup } from "../../account";
import { useAccountStore } from "../../account/account-store";
import { OnboardingAgentsStep } from "../../agent-links";
import { ChatGptCard } from "../../agent-panel/setup/chatgpt";
import { useChatGptStore } from "../../agent-panel/setup/chatgpt/model/chatgpt-store";
import { AvatarChooser } from "../avatar/avatar-chooser";
import type { useAvatarPicker } from "../avatar/use-avatar-picker";
import { MAX_NAME_LENGTH, nameProblem } from "../model/profile-name";
import { useProfileStore } from "../profile-store";
import type { OnboardingStep } from "./onboarding-steps";

export const SETUP_COPY = {
  profile: { title: "Make it yours", description: "Enter your name. A picture is optional." },
  account: { title: "Connect AbabilX", description: "Use your AbabilX identity in Folio. Your notes stay on this device." },
  agents: { title: "Bring your own AI", description: "Summarize notes, pull out tasks, and pick up where you left off." },
} satisfies Record<Exclude<OnboardingStep, "welcome">, { title: string; description: string }>;

interface StepNavigation {
  onBack: () => void;
  onNext: () => void;
}

export function SetupProfile({ name, onName, picker, onBack, onNext }: StepNavigation & {
  name: string;
  onName: (name: string) => void;
  picker: ReturnType<typeof useAvatarPicker>;
}) {
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState(false);
  const invalidName = nameProblem(name);
  const waiting = saving || picker.busy;

  async function save(event: FormEvent) {
    event.preventDefault();
    if (waiting || invalidName) return;
    setSaving(true);
    setProblem(false);
    try {
      await useProfileStore.getState().save(name, picker.imageId);
      onNext();
    } catch {
      setProblem(true);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form id="welcome-profile-form" className="welcome-step-body welcome-profile-form" aria-busy={waiting} onSubmit={(event) => void save(event)}>
        <AvatarChooser name={name} picker={picker} size={64} />
        <div className="welcome-profile-name">
          <label htmlFor="welcome-name">Your name</label>
          <input
            id="welcome-name"
            className="welcome-field"
            value={name}
            autoComplete="name"
            maxLength={MAX_NAME_LENGTH * 2}
            aria-invalid={Boolean(name.trim() && invalidName)}
            onChange={(event) => onName(event.target.value)}
          />
          {name.trim() && invalidName && <p className="welcome-error" role="alert">{invalidName}</p>}
        </div>
        {problem && <p className="welcome-error" role="alert">Couldn’t save your profile. Please try again.</p>}
      </form>
      <div className="welcome-actions">
        <button type="submit" form="welcome-profile-form" className="welcome-create" disabled={waiting || Boolean(invalidName)}>
          {saving && <LiquidFill size="xs" label="Saving your profile" />}
          Save and continue
        </button>
        <button type="button" className="welcome-back" disabled={waiting} onClick={onBack}>Back</button>
      </div>
    </>
  );
}

export function SetupAccount({ onBack, onNext }: StepNavigation) {
  const status = useAccountStore((state) => state.status);
  const waiting = useAccountStore((state) => state.step === "waiting");
  return (
    <>
      <div className="welcome-step-body" aria-busy={waiting}>
        {status?.available ? <AccountGroup /> : status
          ? <p className="welcome-note">AbabilX sign-in is unavailable in this build.</p>
          : <LiquidFill size="sm" label="Checking account availability" />}
        <p className="welcome-note">Sharing notes and collaborating with other people are planned for AbabilX accounts.</p>
      </div>
      <div className="welcome-actions">
        <button type="button" className={status?.state === "signed_in" ? "welcome-create" : "welcome-skip"} disabled={waiting} onClick={onNext}>
          {status?.state === "signed_in" ? "Continue" : "Skip for now"}
        </button>
        <button type="button" className="welcome-back" disabled={waiting} onClick={onBack}>Back</button>
      </div>
    </>
  );
}

type AgentChoice = "chatgpt" | "installed";

export function SetupAgents({ onBack, onNext, onSkip, creating, problem, canCreate }: StepNavigation & {
  creating: boolean;
  problem: boolean;
  canCreate: boolean;
  onSkip: () => void;
}) {
  const [choice, setChoice] = useState<AgentChoice | null>(null);
  const [connecting, setConnecting] = useState(false);
  const signingIn = useChatGptStore((state) => state.step === "waiting");
  const waiting = signingIn || connecting || creating;
  function pick(next: AgentChoice) {
    setChoice(choice === next ? null : next);
  }

  return (
    <>
      <div className="welcome-provider-choices" role="group" aria-label="Choose how to connect AI">
        <button type="button" aria-expanded={choice === "chatgpt"} aria-controls="welcome-agent-options" disabled={waiting} onClick={() => pick("chatgpt")}>
          ChatGPT
        </button>
        <button type="button" aria-expanded={choice === "installed"} aria-controls="welcome-agent-options" disabled={waiting} onClick={() => pick("installed")}>
          Installed agents
        </button>
      </div>
      <div className="welcome-step-body welcome-agent-options" id="welcome-agent-options" aria-busy={waiting}>
        <p className="welcome-note">Cloud agents can send your prompts and the notes they read to their provider.</p>
        {choice === "chatgpt" && <ChatGptCard />}
        {choice === "installed" && <OnboardingAgentsStep onConnecting={setConnecting} />}
      </div>
      {problem && <p className="welcome-error" role="alert">Couldn’t create your note. Please try again.</p>}
      <div className="welcome-actions">
        <button type="button" className="welcome-create" disabled={!canCreate || waiting} onClick={onNext}>
          {creating && <LiquidFill size="xs" label="Creating note" />}
          {creating ? "Creating your note…" : "Create my first note"}
        </button>
        <button type="button" className="welcome-skip" disabled={waiting} onClick={onSkip}>Skip for now</button>
        <button type="button" className="welcome-back" disabled={waiting} onClick={onBack}>Back</button>
      </div>
    </>
  );
}
