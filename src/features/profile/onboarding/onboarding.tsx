import { useCallback, useEffect, useState, type FormEvent } from "react";
import { OnboardingAgentsStep } from "../../agent-links";
import { OnboardingShortcutStep } from "../../quick-capture/onboarding-shortcut-step";
import { useToastStore } from "../../../stores/toast-store";
import { AvatarChooser } from "../avatar/avatar-chooser";
import { useAvatarPicker } from "../avatar/use-avatar-picker";
import { MAX_NAME_LENGTH, nameProblem } from "../model/profile-name";
import { nextStep, showsFollowUpStep, type OnboardingStep } from "./onboarding-steps";
import { useProfileStore } from "../profile-store";
import "./onboarding.css";
import { LiquidFill } from "../../../components/liquid-fill";

export function Onboarding() {
  const loaded = useProfileStore((state) => state.loaded);
  const profile = useProfileStore((state) => state.profile);
  const [step, setStep] = useState<OnboardingStep>("welcome");
  const finishAgentsStep = useCallback(() => setStep(nextStep("agents")), []);
  const finishShortcutStep = useCallback(() => setStep(nextStep("shortcut")), []);

  useEffect(() => {
    useProfileStore.getState().load().catch((error) => useToastStore.getState().show(String(error)));
  }, []);

  if (profile && showsFollowUpStep(step)) {
    if (step === "agents") return <OnboardingAgentsStep onDone={finishAgentsStep} />;
    return <OnboardingShortcutStep onDone={finishShortcutStep} />;
  }
  if (!loaded || profile) return null;
  return <WelcomeForm onStep={setStep} />;
}

function WelcomeForm({ onStep }: { onStep: (step: OnboardingStep) => void }) {
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const picker = useAvatarPicker(null);
  const problem = nameProblem(name);

  async function finish(event: FormEvent) {
    event.preventDefault();
    if (problem || saving) return;
    setSaving(true);
    try {
      onStep(nextStep("welcome"));
      await useProfileStore.getState().save(name, picker.imageId);
    } catch (error) {
      onStep("welcome");
      useToastStore.getState().show(String(error));
      setSaving(false);
    }
  }

  return (
    <div className="onboarding" role="dialog" aria-modal="true" aria-label="Welcome to Folio Note">
      <form className="onboarding-card" onSubmit={finish}>
        <h1 className="onboarding-title">Welcome to Folio Note</h1>
        <p className="onboarding-hint">Your notes stay on this computer. Tell us what to call you.</p>
        <AvatarChooser name={name} picker={picker} size={88} />
        <input
          className="onboarding-name"
          placeholder="Your name"
          aria-label="Your name"
          value={name}
          autoFocus
          maxLength={MAX_NAME_LENGTH * 2}
          onChange={(event) => setName(event.target.value)}
        />
        {name.trim() && problem && <p className="onboarding-problem">{problem}</p>}
        <button type="submit" className="onboarding-continue" disabled={Boolean(problem) || saving || picker.busy}>
          {saving && <LiquidFill size="xs" label="Saving profile" />}
          Continue
        </button>
      </form>
    </div>
  );
}
