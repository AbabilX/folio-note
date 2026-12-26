const NAMES: Record<string, string[]> = {
  "💡": ["tip", "hint"],
  "ℹ️": ["note", "info"],
  "✅": ["success", "check", "done"],
  "⚠️": ["warning", "caution", "attention"],
  "❗": ["important"],
  "📌": ["todo", "example"],
  "❓": ["question", "faq", "help"],
  "🔥": ["danger", "error", "bug", "failure", "fail", "missing"],
};

const MARKER = /^(\[!([a-z]+)\]([-+]?))(?:[ \t]+(.*?))?[ \t]*$/i;

export interface NamedCallout {
  icon: string;
  marker: string;
  title: string;
  foldable: boolean;
  defaultTitle: string;
}

export function readNamedCallout(quoted: string): NamedCallout | null {
  const match = MARKER.exec(quoted.split("\n", 1)[0]);
  if (!match) return null;
  const [, marker, name, fold, title = ""] = match;
  const icon = Object.keys(NAMES).find((candidate) => NAMES[candidate].includes(name.toLowerCase()));
  if (!icon) return null;
  const defaultTitle = name[0].toUpperCase() + name.slice(1).toLowerCase();
  return { icon, marker, title, foldable: fold !== "", defaultTitle };
}
