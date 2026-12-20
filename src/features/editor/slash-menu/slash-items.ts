import {
  ArrowRight01Icon,
  Attachment01Icon,
  BulbIcon,
  CheckListIcon,
  FlowchartIcon,
  FunctionIcon,
  Heading01Icon,
  Heading02Icon,
  Heading03Icon,
  Image01Icon,
  Layout3ColumnIcon,
  LayoutTwoColumnIcon,
  LeftToRightListBulletIcon,
  LeftToRightListNumberIcon,
  MinusSignIcon,
  QuoteDownIcon,
  SourceCodeIcon,
  SquareRootSquareIcon,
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
  | "toc"
  | "toggle"
  | "mathBlock"
  | "mathInline"
  | "mermaid"
  | "columns2"
  | "columns3";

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
  { id: "toggle", title: "Toggle", hint: "Content you can fold away", icon: ArrowRight01Icon, keywords: ["collapse", "details", "fold", "dropdown"] },
  { id: "mathBlock", title: "Math equation", hint: "A formula on its own line", icon: SquareRootSquareIcon, keywords: ["latex", "katex", "formula", "tex"] },
  { id: "mathInline", title: "Inline math", hint: "A formula inside the text", icon: FunctionIcon, keywords: ["latex", "katex", "formula", "tex"] },
  { id: "mermaid", title: "Diagram", hint: "Mermaid flowchart or chart", icon: FlowchartIcon, keywords: ["mermaid", "flowchart", "chart", "graph"] },
  { id: "columns2", title: "2 columns", hint: "Side by side blocks", icon: LayoutTwoColumnIcon, keywords: ["columns", "layout", "side"] },
  { id: "columns3", title: "3 columns", hint: "Three side by side", icon: Layout3ColumnIcon, keywords: ["columns", "layout", "side"] },
];

function matchesWord(item: SlashItem, word: string): boolean {
  if (item.title.toLowerCase().includes(word)) return true;
  return item.keywords.some((keyword) => keyword.includes(word));
}

function matches(item: SlashItem, query: string): boolean {
  return query.split(/\s+/).every((word) => matchesWord(item, word));
}

export function filterSlashItems(rawQuery: string): SlashItem[] {
  const query = rawQuery.trim().toLowerCase().replace(/\s+/g, " ");
  if (!query) return SLASH_ITEMS;
  const found = SLASH_ITEMS.filter((item) => matches(item, query));
  const startsWithQuery = found.filter((item) => item.title.toLowerCase().startsWith(query));
  const others = found.filter((item) => !item.title.toLowerCase().startsWith(query));
  return [...startsWithQuery, ...others];
}

export function keepsSlashMenuOpen(rawQuery: string): boolean {
  if (!/\s/.test(rawQuery.trim())) return true;
  return filterSlashItems(rawQuery).length > 0;
}
