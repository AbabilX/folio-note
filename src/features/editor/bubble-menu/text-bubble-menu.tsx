import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  AiMagicIcon,
  HighlighterIcon,
  SourceCodeIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
} from "@hugeicons/core-free-icons";
import { isTextSelection, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { pageWindowParams } from "../../../app/page-window/page-window-params";
import { useAgentContextStore } from "../../../stores/agent-context-store";
import { useLayoutStore } from "../../../stores/layout-store";
import { useTreeStore } from "../../../stores/tree-store";
import { trimExcerpt } from "../../agent-panel/model/selection-context";
import { ColorPaletteButton } from "../text-color/color-palette";

type MarkName = "bold" | "italic" | "strike" | "code" | "highlight";

const BUTTONS: { mark: MarkName; icon: IconSvgElement; title: string }[] = [
  { mark: "bold", icon: TextBoldIcon, title: "Bold (⌘B)" },
  { mark: "italic", icon: TextItalicIcon, title: "Italic (⌘I)" },
  { mark: "strike", icon: TextStrikethroughIcon, title: "Strikethrough" },
  { mark: "code", icon: SourceCodeIcon, title: "Inline code (⌘E)" },
  { mark: "highlight", icon: HighlighterIcon, title: "Highlight" },
];

const KEEP_INSIDE_WINDOW = { flip: { padding: 8 }, shift: { padding: 8 } };

function canShowAgent(): boolean {
  return pageWindowParams(window.location.search) === null;
}

function shouldShowMenu({ editor }: { editor: Editor }) {
  const { selection } = editor.state;
  if (selection.empty || !isTextSelection(selection)) return false;
  const canFormat = editor.isEditable && !editor.isActive("codeBlock");
  return canFormat || canShowAgent();
}

export function TextBubbleMenu({ editor, pageId }: { editor: Editor; pageId: number }) {
  const showAgent = canShowAgent();
  const state = useEditorState({
    editor,
    selector: ({ editor: current }) => ({
      marks: BUTTONS.map((button) => current.isActive(button.mark)),
      canFormat: current.isEditable && !current.isActive("codeBlock"),
    }),
  });

  function mentionSelection() {
    const { from, to } = editor.state.selection;
    const excerpt = trimExcerpt(editor.state.doc.textBetween(from, to, "\n"));
    if (!excerpt) return;
    const node = useTreeStore.getState().nodes.find((item) => item.id === pageId);
    const context = useAgentContextStore.getState();
    context.attach({ id: pageId, title: node?.title || "Untitled", kind: "page", excerpt });
    const layout = useLayoutStore.getState();
    if (!layout.rightOpen) layout.toggle("right");
    context.requestFocus();
  }

  return (
    <BubbleMenu editor={editor} shouldShow={shouldShowMenu} options={KEEP_INSIDE_WINDOW} className="bubble-menu">
      {state.canFormat &&
        BUTTONS.map((button, index) => (
          <button
            key={button.mark}
            type="button"
            className="bubble-button"
            data-active={state.marks[index]}
            title={button.title}
            aria-label={button.title}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => editor.chain().focus().toggleMark(button.mark).run()}
          >
            <HugeiconsIcon icon={button.icon} size={16} strokeWidth={1.8} />
          </button>
        ))}
      {state.canFormat && <ColorPaletteButton editor={editor} />}
      {state.canFormat && showAgent && <span className="bubble-divider" aria-hidden="true" />}
      {showAgent && (
        <button
          type="button"
          className="bubble-button bubble-button-agent"
          title="Mention in agent"
          aria-label="Mention in agent"
          onMouseDown={(event) => event.preventDefault()}
          onClick={mentionSelection}
        >
          <HugeiconsIcon icon={AiMagicIcon} size={16} strokeWidth={1.8} />
        </button>
      )}
    </BubbleMenu>
  );
}
