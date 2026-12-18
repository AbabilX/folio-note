import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import {
  HighlighterIcon,
  SourceCodeIcon,
  TextBoldIcon,
  TextItalicIcon,
  TextStrikethroughIcon,
} from "@hugeicons/core-free-icons";
import { isTextSelection, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";

type MarkName = "bold" | "italic" | "strike" | "code" | "highlight";

const BUTTONS: { mark: MarkName; icon: IconSvgElement; title: string }[] = [
  { mark: "bold", icon: TextBoldIcon, title: "Bold (⌘B)" },
  { mark: "italic", icon: TextItalicIcon, title: "Italic (⌘I)" },
  { mark: "strike", icon: TextStrikethroughIcon, title: "Strikethrough" },
  { mark: "code", icon: SourceCodeIcon, title: "Inline code (⌘E)" },
  { mark: "highlight", icon: HighlighterIcon, title: "Highlight" },
];

const KEEP_INSIDE_WINDOW = { flip: { padding: 8 }, shift: { padding: 8 } };

function shouldShowMenu({ editor }: { editor: Editor }) {
  const { selection } = editor.state;
  return !selection.empty && isTextSelection(selection) && !editor.isActive("codeBlock");
}

export function TextBubbleMenu({ editor }: { editor: Editor }) {
  const active = useEditorState({
    editor,
    selector: ({ editor: current }) => BUTTONS.map((button) => current.isActive(button.mark)),
  });

  return (
    <BubbleMenu editor={editor} shouldShow={shouldShowMenu} options={KEEP_INSIDE_WINDOW} className="bubble-menu">
      {BUTTONS.map((button, index) => (
        <button
          key={button.mark}
          className="bubble-button"
          data-active={active[index]}
          title={button.title}
          aria-label={button.title}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.chain().focus().toggleMark(button.mark).run()}
        >
          <HugeiconsIcon icon={button.icon} size={16} strokeWidth={1.8} />
        </button>
      ))}
    </BubbleMenu>
  );
}
