import { isTextSelection, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";

type MarkName = "bold" | "italic" | "strike" | "code" | "highlight";

const BUTTONS: { mark: MarkName; label: string; title: string }[] = [
  { mark: "bold", label: "B", title: "Bold (⌘B)" },
  { mark: "italic", label: "i", title: "Italic (⌘I)" },
  { mark: "strike", label: "S", title: "Strikethrough" },
  { mark: "code", label: "</>", title: "Inline code (⌘E)" },
  { mark: "highlight", label: "H", title: "Highlight" },
];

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
    <BubbleMenu editor={editor} shouldShow={shouldShowMenu} className="bubble-menu">
      {BUTTONS.map((button, index) => (
        <button
          key={button.mark}
          className={`bubble-button bubble-${button.mark}`}
          data-active={active[index]}
          title={button.title}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => editor.chain().focus().toggleMark(button.mark).run()}
        >
          {button.label}
        </button>
      ))}
    </BubbleMenu>
  );
}
