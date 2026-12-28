import type { Space } from "../../../lib/types";
import type { SaveStatus } from "../../editor/hooks/save-scheduler";

export function shouldShowWelcome(profileLoaded: boolean, hasProfile: boolean, completed: boolean): boolean {
  return profileLoaded && !hasProfile && !completed;
}

export function firstNoteSpace(spaces: Pick<Space, "id" | "name">[], activeSpaceId: number | null) {
  return spaces.find((space) => space.name === "Home")
    ?? spaces.find((space) => space.id === activeSpaceId)
    ?? spaces[0];
}

export function firstNoteMessage(status: SaveStatus, space: string): string {
  if (status === "saved") return `Saved on this device · ${space}`;
  if (status === "idle") return `Changes save automatically in ${space}.`;
  return "";
}

export const ONBOARDING_STEPS = ["welcome", "profile", "account", "agents"] as const;
export type OnboardingStep = (typeof ONBOARDING_STEPS)[number];

export function nextOnboardingStep(step: OnboardingStep): OnboardingStep {
  return ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) + 1] ?? step;
}

export function previousOnboardingStep(step: OnboardingStep): OnboardingStep {
  return ONBOARDING_STEPS[ONBOARDING_STEPS.indexOf(step) - 1] ?? step;
}

export function restoreOnboardingStep(stored: string | null, hasProfile = true): OnboardingStep {
  if (stored === "name" || stored === "profile") return "profile";
  if (stored === "agents" || stored === "shortcut") return hasProfile ? "agents" : "profile";
  if (stored === "account") return hasProfile ? "account" : "profile";
  return "welcome";
}
