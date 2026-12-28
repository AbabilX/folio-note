import { describe, expect, test } from "bun:test";
import { firstNoteMessage, firstNoteSpace, nextOnboardingStep, ONBOARDING_STEPS, previousOnboardingStep, restoreOnboardingStep, shouldShowWelcome } from "./onboarding-steps";

describe("first-run welcome", () => {
  test("waits for the profile check and skips users with a profile or a completed welcome", () => {
    expect(shouldShowWelcome(false, false, false)).toBe(false);
    expect(shouldShowWelcome(true, true, false)).toBe(false);
    expect(shouldShowWelcome(true, false, true)).toBe(false);
    expect(shouldShowWelcome(true, false, false)).toBe(true);
  });

  test("creates the note in Home even if a different space is active", () => {
    const spaces = [{ id: 3, name: "Work" }, { id: 1, name: "Home" }];
    expect(firstNoteSpace(spaces, 3)).toEqual(spaces[1]);
  });

  test("uses the actual workspace name when Home was renamed or removed", () => {
    const spaces = [{ id: 2, name: "Work" }, { id: 3, name: "বাংলা" }];
    expect(firstNoteSpace(spaces, 3)).toEqual(spaces[1]);
    expect(firstNoteSpace(spaces, null)).toEqual(spaces[0]);
    expect(firstNoteSpace([], null)).toBeUndefined();
  });

  test("only confirms an acknowledged save and uses the actual space name", () => {
    expect(firstNoteMessage("idle", "Home")).toBe("Changes save automatically in Home.");
    expect(firstNoteMessage("saved", "বাংলা")).toBe("Saved on this device · বাংলা");
    for (const status of ["pending", "saving", "conflict", "error"] as const) {
      expect(firstNoteMessage(status, "Home")).toBe("");
    }
  });
});

test("guided setup has four distinct pages", () => {
  expect(ONBOARDING_STEPS).toEqual(["welcome", "profile", "account", "agents"]);
  expect(nextOnboardingStep("welcome")).toBe("profile");
  expect(nextOnboardingStep("profile")).toBe("account");
  expect(nextOnboardingStep("account")).toBe("agents");
  expect(nextOnboardingStep("agents")).toBe("agents");
  expect(previousOnboardingStep("account")).toBe("profile");
  expect(previousOnboardingStep("welcome")).toBe("welcome");
});

test("earlier checkpoints resume at the matching page in the shorter flow", () => {
  expect(restoreOnboardingStep("name")).toBe("profile");
  expect(restoreOnboardingStep("profile")).toBe("profile");
  expect(restoreOnboardingStep("account")).toBe("account");
  expect(restoreOnboardingStep("agents")).toBe("agents");
  expect(restoreOnboardingStep("shortcut")).toBe("agents");
  expect(restoreOnboardingStep("unknown")).toBe("welcome");
  expect(restoreOnboardingStep("done")).toBe("welcome");
});

test("unfinished optional steps require a saved profile on resume", () => {
  for (const checkpoint of ["account", "agents", "shortcut"]) {
    expect(restoreOnboardingStep(checkpoint, false)).toBe("profile");
  }
});
