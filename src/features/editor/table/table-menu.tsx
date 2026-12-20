import { HugeiconsIcon } from "@hugeicons/react";
import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { Fragment } from "react";
import { hasHeaderRow, TABLE_ACTIONS } from "./table-actions";
import { shouldShowTableMenu, tablePosition } from "./table-location";

const KEEP_INSIDE_WINDOW = { placement: "top-start" as const, offset: 8, flip: { padding: 8 }, shift: { padding: 8 } };

function tableAnchor(editor: Editor) {
  const pos = tablePosition(editor.state);
  const element = pos === null ? null : editor.view.nodeDOM(pos);
  if (!(element instanceof HTMLElement)) return null;
  return { getBoundingClientRect: () => element.getBoundingClientRect(), contextElement: element };
}

export function TableMenu({ editor }: { editor: Editor }) {
  const state = useEditorState({ editor, selector: ({ editor: current }) => ({ headerRow: hasHeaderRow(current.state) }) });

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="tableMenu"
      shouldShow={({ editor: current }) => shouldShowTableMenu(current.state, current.isEditable)}
      getReferencedVirtualElement={() => tableAnchor(editor)}
      options={KEEP_INSIDE_WINDOW}
      className="bubble-menu table-menu"
    >
      {TABLE_ACTIONS.map((action, index) => (
        <Fragment key={action.id}>
          {index > 0 && TABLE_ACTIONS[index - 1].group !== action.group && <span className="bubble-divider" aria-hidden="true" />}
          <button
            type="button"
            className="bubble-button"
            data-active={action.id === "headerRow" ? state.headerRow : undefined}
            title={action.title}
            aria-label={action.title}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => action.run(editor.chain().focus()).run()}
          >
            <HugeiconsIcon icon={action.icon} size={16} strokeWidth={1.8} />
          </button>
        </Fragment>
      ))}
    </BubbleMenu>
  );
}
