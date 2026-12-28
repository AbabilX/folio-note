export type SectionId =
  | "general"
  | "profile"
  | "privacy"
  | "appearance"
  | "editor"
  | "sidebar"
  | "agents"
  | "data"
  | "shortcuts"
  | "about";

export interface SectionInfo {
  id: SectionId;
  name: string;
  words: string;
}

export const SECTIONS: SectionInfo[] = [
  { id: "general", name: "General", words: "open at login startup background tray menu bar keep running close window start in language" },
  { id: "profile", name: "Profile", words: "name picture photo avatar you me account ababilx sign in out login" },
  { id: "privacy", name: "Privacy", words: "lock pin password security touch id" },
  { id: "appearance", name: "Appearance", words: "theme dark light black paper nord rose accent color sidebar motion size" },
  { id: "editor", name: "Editor", words: "font serif mono text size line spacing page width spell check saved paste markdown" },
  { id: "sidebar", name: "Sidebar & spaces", words: "swipe sensitivity space dots folders" },
  { id: "agents", name: "Agents", words: "mcp claude code gemini codex cursor ai model openrouter chatgpt openai deepseek" },
  { id: "data", name: "Data", words: "open shared link storage folder path files database offline export markdown zip backup restore automatic weekly" },
  { id: "shortcuts", name: "Keyboard shortcuts", words: "keys shortcut command" },
  { id: "about", name: "About", words: "version open source folio note folio" },
];

export function filterSections(sections: SectionInfo[], query: string) {
  const needle = query.trim().toLowerCase();
  if (!needle) return sections;
  return sections.filter((section) => `${section.name} ${section.words}`.toLowerCase().includes(needle));
}
