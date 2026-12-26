import StarterKit from "@tiptap/starter-kit";
import { TaskList } from "@tiptap/extension-task-list";
import { TaskItem } from "@tiptap/extension-task-item";
import { Placeholder } from "@tiptap/extension-placeholder";
import { Markdown } from "@tiptap/markdown";
import { LiveChanges } from "../live-sync/live-changes-extension";
import { AttachmentNode } from "./attachment-node/attachment-node";
import { BlockSelection } from "./block-selection/block-selection-extension";
import { CalloutNode } from "./callout-node/callout-node";
import { ClickToType } from "./click-to-type/click-to-type";
import { CodeBlock } from "./code-block/code-block-extension";
import { ControlCharGuard } from "./control-char-guard/control-char-guard";
import { ColumnNode, ColumnsNode, FolioDocument } from "./columns/columns-schema";
import { BlockDragHandle } from "./drag-handle/drag-handle-extension";
import { MathBlock, MathInline } from "./math/math-nodes";
import { ColorHighlight, TextColorMark } from "./text-color/color-marks";
import { Toggle } from "./toggle-block/toggle-node";
import { ToggleSummaryNode } from "./toggle-block/toggle-schema";
import "./columns/columns.css";
import { FindInPage } from "./find-replace/find-extension";
import { LinkCard } from "./link-card/link-card-extension";
import { FileDrop } from "./upload/file-drop-extension";
import { FootnoteText } from "./markdown/footnote-text";
import { MarkdownPaste } from "./markdown/markdown-paste-extension";
import { WikiLink } from "./page-mention/wiki-link-extension";
import { PageLinkClick } from "./page-link/page-link-click";
import { PageMention } from "./page-mention/mention-extension";
import { DateChip } from "./date-chip/date-chip-extension";
import { EmojiSuggestion } from "./emoji-menu/emoji-extension";
import { SlashCommand } from "./slash-menu/slash-extension";
import { tableExtensions } from "./table/table-extensions";
import { TableOfContents } from "./toc-block/toc-extension";
import { DatabaseBlock } from "./database-block/database-block-extension";
import { NoTextSuggestions } from "./text-suggestions/no-text-suggestions";

function placeholderText({ node }: { node: { type: { name: string }; attrs: Record<string, unknown> } }) {
  if (node.type.name === "heading") return `Heading ${node.attrs.level}`;
  if (node.type.name === "callout") return "Write a note…";
  return "Type '/' for commands";
}

export function buildExtensions(pickFile: (accept: string) => void, pageId: number | null = null) {
  return [
    StarterKit.configure({ document: false, codeBlock: false, trailingNode: false, link: { openOnClick: false, autolink: true, protocols: ["folio", "cairn"] } }),
    FolioDocument,
    TaskList,
    TaskItem.configure({ nested: true }),
    ...tableExtensions(),
    Placeholder.configure({ placeholder: placeholderText }),
    ColorHighlight,
    TextColorMark,
    Markdown,
    FootnoteText,
    WikiLink,
    AttachmentNode,
    CalloutNode,
    CodeBlock,
    Toggle,
    ToggleSummaryNode,
    MathInline,
    MathBlock,
    ColumnsNode,
    ColumnNode,
    BlockSelection,
    BlockDragHandle,
    ClickToType,
    ControlCharGuard,
    FindInPage,
    TableOfContents,
    DatabaseBlock,
    FileDrop,
    MarkdownPaste,
    PageLinkClick,
    LinkCard,
    PageMention,
    DateChip,
    EmojiSuggestion,
    SlashCommand.configure({ pickFile, pageId }),
    LiveChanges,
    NoTextSuggestions,
  ];
}
