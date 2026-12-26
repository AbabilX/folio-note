const PROBLEMS = new Map<unknown, string>([
  ["unreachable", "Could not sign in. Check your internet and try again."],
  ["too_late", "That took too long. Try again."],
  ["no_browser", "Could not open your browser. Try again."],
  ["refused", "The sign-in was not accepted. Try again."],
  ["not_saved", "The sign-in could not be saved on this computer. Try again."],
]);

/** What to say after a sign-in that did not work. Null when the person stopped it. */
export function signInProblem(problem: unknown): string | null {
  if (problem === "cancelled") return null;
  return PROBLEMS.get(problem) ?? "Could not sign in. Try again.";
}
