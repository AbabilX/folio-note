import type { countChanges } from "./version-diff";

export function changeSummary(counts: ReturnType<typeof countChanges>): string {
  const happened = (["added", "removed", "changed"] as const).filter((kind) => counts[kind] > 0);
  if (happened.length === 0) return "No changes";
  return happened
    .map((kind, index) => {
      const block = counts[kind] === 1 ? "block " : "blocks ";
      return `${counts[kind]} ${index === 0 ? block : ""}${kind}`;
    })
    .join(", ");
}
