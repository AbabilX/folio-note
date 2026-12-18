export type ReloadDecision = "ignore" | "reload" | "ask";

interface ReloadFacts {
  remoteContent: string;
  syncedContent: string;
  hasUnsavedChanges: boolean;
}

export function decideReload({ remoteContent, syncedContent, hasUnsavedChanges }: ReloadFacts): ReloadDecision {
  if (remoteContent === syncedContent) return "ignore";
  return hasUnsavedChanges ? "ask" : "reload";
}
