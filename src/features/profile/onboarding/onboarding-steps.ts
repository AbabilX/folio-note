export const ONBOARDING_STEPS = ["welcome", "agents", "shortcut"] as const;

export type OnboardingStep = (typeof ONBOARDING_STEPS)[number] | "done";

export function nextStep(step: OnboardingStep): OnboardingStep {
  if (step === "done") return "done";
  return ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) + 1] ?? "done";
}

export function showsFollowUpStep(step: OnboardingStep): boolean {
  return step === "agents" || step === "shortcut";
}
