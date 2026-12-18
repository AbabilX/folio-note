export type SlashItemId =
  | "text"
  | "heading1"
  | "heading2"
  | "heading3"
  | "bullet"
  | "numbered"
  | "todo"
  | "quote"
  | "code"
  | "divider"
  | "table"
  | "callout"
  | "image"
  | "file";

export interface SlashItem {
  id: SlashItemId;
  title: string;
  hint: string;
  icon: string;
  keywords: string[];
}

export const SLASH_ITEMS: SlashItem[] = [
  { id: "text", title: "Text", hint: "Plain paragraph", icon: "¶", keywords: ["paragraph", "plain"] },
  { id: "heading1", title: "Heading 1", hint: "Big section title", icon: "H1", keywords: ["h1", "title"] },
  { id: "heading2", title: "Heading 2", hint: "Medium section title", icon: "H2", keywords: ["h2", "subtitle"] },
  { id: "heading3", title: "Heading 3", hint: "Small section title", icon: "H3", keywords: ["h3"] },
  { id: "bullet", title: "Bullet list", hint: "Simple list", icon: "•", keywords: ["ul", "unordered", "list"] },
  { id: "numbered", title: "Numbered list", hint: "List with numbers", icon: "1.", keywords: ["ol", "ordered", "list"] },
  { id: "todo", title: "To-do list", hint: "Track tasks", icon: "☑", keywords: ["todo", "task", "checkbox", "check"] },
  { id: "quote", title: "Quote", hint: "Capture a quote", icon: "❝", keywords: ["blockquote"] },
  { id: "code", title: "Code block", hint: "Code snippet", icon: "</>", keywords: ["snippet", "pre"] },
  { id: "divider", title: "Divider", hint: "Separate sections", icon: "—", keywords: ["hr", "line", "rule"] },
  { id: "table", title: "Table", hint: "Rows and columns", icon: "▦", keywords: ["grid"] },
  { id: "callout", title: "Callout", hint: "Make text stand out", icon: "💡", keywords: ["note", "info", "tip"] },
  { id: "image", title: "Image", hint: "Upload a picture", icon: "🖼️", keywords: ["photo", "picture", "png", "jpg"] },
  {
    id: "file",
    title: "File",
    hint: "PDF, Excel or any file",
    icon: "📎",
    keywords: ["pdf", "excel", "sheet", "xlsx", "csv", "attachment", "upload"],
  },
];

function matches(item: SlashItem, query: string): boolean {
  if (item.title.toLowerCase().includes(query)) return true;
  return item.keywords.some((keyword) => keyword.includes(query));
}

export function filterSlashItems(rawQuery: string): SlashItem[] {
  const query = rawQuery.trim().toLowerCase();
  if (!query) return SLASH_ITEMS;
  const found = SLASH_ITEMS.filter((item) => matches(item, query));
  const startsWithQuery = found.filter((item) => item.title.toLowerCase().startsWith(query));
  const others = found.filter((item) => !item.title.toLowerCase().startsWith(query));
  return [...startsWithQuery, ...others];
}
