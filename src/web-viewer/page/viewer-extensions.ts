import { getSchema, type AnyExtension, type JSONContent } from "@tiptap/core";
import { Table, TableKit } from "@tiptap/extension-table";
import { TaskItem } from "@tiptap/extension-task-item";
import { TaskList } from "@tiptap/extension-task-list";
import { Node } from "@tiptap/pm/model";
import StarterKit from "@tiptap/starter-kit";
import { AttachmentNode } from "../../features/editor/attachment-node/attachment-node";
import { CalloutNode } from "../../features/editor/callout-node/callout-node";
import { ColumnNode, ColumnsNode, FolioDocument } from "../../features/editor/columns/columns-schema";
import { LinkCard } from "../../features/editor/link-card/link-card-extension";
import { MathBlock, MathInline } from "../../features/editor/math/math-nodes";
import { CellBackground } from "../../features/editor/table/cell-style";
import { CELL_MIN_WIDTH } from "../../features/editor/table/table-extensions";
import { ColorHighlight, TextColorMark } from "../../features/editor/text-color/color-marks";
import { TableOfContents } from "../../features/editor/toc-block/toc-extension";
import { Toggle } from "../../features/editor/toggle-block/toggle-node";
import { ToggleSummaryNode } from "../../features/editor/toggle-block/toggle-schema";
import { itemOfLink, MAX_ITEMS } from "../links/item-link";
import "../../features/editor/columns/columns.css";
import { ReadOnlyDates } from "./read-only-dates";
import { StillSelection } from "./still-selection";

/** Editor extensions with nothing to draw in a page that cannot be changed. */
export const EDITING_ONLY = [
  "tableColumnResize", "tableKeys", "tableTab", "tablePaste", "placeholder", "markdown", "footnoteText", "wikiLink", "blockSelection",
  "blockDragHandle", "clickToType", "controlCharGuard", "findInPage", "databaseBlock", "fileDrop", "markdownPaste", "pageLinkClick",
  "pageMention", "emojiSuggestion", "slashCommand", "liveChanges", "noTextSuggestions",
];

/** The link mark draws no `folio:` address. An item address of a shared folder is the one exception. */
const isDrawnLink = (url: string, { defaultValidate }: { defaultValidate: (url: string) => boolean }) => itemOfLink(url, MAX_ITEMS) !== null || defaultValidate(url);

/** Without `codeBlock` the plain one of the starter kit is used, which has no colours. */
export function buildViewerExtensions(codeBlock: AnyExtension | null): AnyExtension[] {
  return [
    StarterKit.configure({
      document: false,
      codeBlock: codeBlock ? false : {},
      trailingNode: false,
      undoRedo: false,
      dropcursor: false,
      gapcursor: false,
      link: { openOnClick: false, autolink: false, linkOnPaste: false, isAllowedUri: isDrawnLink },
    }),
    FolioDocument,
    TaskList,
    TaskItem.configure({ nested: true }),
    TableKit.configure({ table: false }),
    Table.configure({ resizable: false, renderWrapper: true, cellMinWidth: CELL_MIN_WIDTH }),
    CellBackground,
    ColorHighlight,
    TextColorMark,
    AttachmentNode,
    CalloutNode,
    Toggle,
    ToggleSummaryNode,
    MathInline,
    MathBlock,
    ColumnsNode,
    ColumnNode,
    TableOfContents,
    LinkCard,
    ReadOnlyDates,
    StillSelection,
    ...(codeBlock ? [codeBlock] : []),
  ];
}

export function usesCode(node: JSONContent): boolean {
  return node.type === "codeBlock" || (node.content ?? []).some(usesCode);
}

/** The code block brings the colours of many languages, so it is loaded only when the note has code. */
export async function loadViewerExtensions(doc: JSONContent): Promise<AnyExtension[]> {
  return buildViewerExtensions(usesCode(doc) ? (await import("../code/viewer-code-block")).ViewerCodeBlock : null);
}

export function fitsSchema(doc: JSONContent, extensions: AnyExtension[]): boolean {
  try {
    Node.fromJSON(getSchema(extensions), doc).check();
    return true;
  } catch {
    return false;
  }
}
