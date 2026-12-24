export interface CalloutLook {
  icon: string;
  name: string;
  tone: string;
}

export const CALLOUT_LOOKS: CalloutLook[] = [
  { icon: "💡", name: "Tip", tone: "tip" },
  { icon: "ℹ️", name: "Info", tone: "info" },
  { icon: "✅", name: "Success", tone: "success" },
  { icon: "⚠️", name: "Warning", tone: "warning" },
  { icon: "❗", name: "Danger", tone: "danger" },
  { icon: "📌", name: "Pin", tone: "pin" },
  { icon: "❓", name: "Question", tone: "question" },
  { icon: "🔥", name: "Hot", tone: "hot" },
];

export const DEFAULT_CALLOUT_ICON = CALLOUT_LOOKS[0].icon;

const VARIATION = "\uFE0F";
const bare = (icon: string) => icon.replace(VARIATION, "");

export function lookOf(icon: unknown): CalloutLook {
  const wanted = typeof icon === "string" ? bare(icon) : "";
  return CALLOUT_LOOKS.find((look) => bare(look.icon) === wanted) ?? CALLOUT_LOOKS[0];
}

export function readMarker(text: string): { icon: string; rest: string } | null {
  const look = CALLOUT_LOOKS.find((candidate) => text.startsWith(bare(candidate.icon)));
  if (!look) return null;
  let rest = text.slice(bare(look.icon).length);
  if (rest.startsWith(VARIATION)) rest = rest.slice(1);
  if (rest && rest[0] !== " " && rest[0] !== "\n") return null;
  return { icon: look.icon, rest: rest.slice(1) };
}
