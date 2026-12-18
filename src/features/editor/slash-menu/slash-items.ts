import {
  Attachment01Icon,
  BulbIcon,
  CheckListIcon,
  Heading01Icon,
  Heading02Icon,
  Heading03Icon,
  Image01Icon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  MinusSignIcon,
  QuoteDownIcon,
  SourceCodeIcon,
  Table01Icon,
  TableOfContentsIcon,
  TextIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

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
  | "file"
  | "toc";

export interface SlashItem {
  id: SlashItemId;
  title: string;
  hint: string;
  icon: IconSvgElement;
  keywords: string[];
}

export const SLASH_ITEMS: SlashItem[] = [
  { id: "text", title: "Text", hint: "Plain paragraph", icon: TextIcon, keywords: ["paragraph", "plain"] },
  { id: "heading1", title: "Heading 1", hint: "Big section title", icon: Heading01Icon, keywords: ["h1", "title"] },
  { id: "heading2", title: "Heading 2", hint: "Medium section title", icon: Heading02Icon, keywords: ["h2", "subtitle"] },
  { id: "heading3", title: "Heading 3", hint: "Small section title", icon: Heading03Icon, keywords: ["h3"] },
  { id: "bullet", title: "Bullet list", hint: "Simple list", icon: LeftToRightListBulletIcon, keywords: ["ul", "unordered", "list"] },
  { id: "numbered", title: "Numbered list", hint: "List with numbers", icon: LeftToRightListNumberIcon, keywords: ["ol", "ordered", "list"] },
  { id: "todo", title: "To-do list", hint: "Track tasks", icon: CheckListIcon, keywords: ["todo", "task", "checkbox", "check"] },
  { id: "quote", title: "Quote", hint: "Capture a quote", icon: QuoteDownIcon, keywords: ["blockquote"] },
  { id: "code", title: "Code block", hint: "Code snippet", icon: SourceCodeIcon, keywords: ["snippet", "pre"] },
  { id: "divider", title: "Divider", hint: "Separate sections", icon: MinusSignIcon, keywords: ["hr", "line", "rule"] },
  { id: "table", title: "Table", hint: "Rows and columns", icon: Table01Icon, keywords: ["grid"] },
  { id: "callout", title: "Callout", hint: "Make text stand out", icon: BulbIcon, keywords: ["note", "info", "tip"] },
  { id: "image", title: "Image", hint: "Upload a picture", icon: Image01Icon, keywords: ["photo", "picture", "png", "jpg"] },
  {
    id: "file",
    title: "File",
    hint: "PDF, Excel or any file",
    icon: Attachment01Icon,
    keywords: ["pdf", "excel", "sheet", "xlsx", "csv", "attachment", "upload"],
  },
  {
    id: "toc",
    title: "Table of contents",
    hint: "Links to every heading",
    icon: TableOfContentsIcon,
    keywords: ["toc", "contents", "outline", "index"],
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
