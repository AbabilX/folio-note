import { HugeiconsIcon } from "@hugeicons/react";
import { useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import { Fragment } from "react";
import { selectedCellValue } from "./cell-style";
import { CellStyleMenu } from "./cell-style-menu";
import { actionTooltip, hasHeaderColumn, hasHeaderRow, isActionAvailable, TABLE_ACTIONS, type TableActionId } from "./table-actions";
import { shouldShowTableMenu, tablePosition } from "./table-location";

const ABOVE_THE_TABLE = { placement: "top-start" as const, offset: 6, flip: false, shift: { padding: 8, crossAxis: true } };

function tableAnchor(editor: Editor) {
  const pos = tablePosition(editor.state);
  const element = pos === null ? null : editor.view.nodeDOM(pos);
  if (!(element instanceof HTMLElement)) return null;
  return { getBoundingClientRect: () => element.getBoundingClientRect(), contextElement: element };
}

function readMenuState(editor: Editor) {
  const available = Object.fromEntries(TABLE_ACTIONS.map((action) => [action.id, isActionAvailable(action, editor)])) as Record<TableActionId, boolean>;
  return {
    available,
    headerRow: hasHeaderRow(editor.state),
    headerColumn: hasHeaderColumn(editor.state),
    background: selectedCellValue(editor.state, "background"),
    align: selectedCellValue(editor.state, "align"),
  };
}

export function TableMenu({ editor }: { editor: Editor }) {
  const state = useEditorState({ editor, selector: ({ editor: current }) => (shouldShowTableMenu(current.state, current.isEditable) ? readMenuState(current) : null) });
  const visible = TABLE_ACTIONS.filter((action) => !action.onlyWhenPossible || state?.available[action.id]);
  const active: Partial<Record<TableActionId, boolean>> = { headerRow: state?.headerRow, headerColumn: state?.headerColumn };

  return (
    <BubbleMenu
      editor={editor}
      pluginKey="tableMenu"
      shouldShow={({ editor: current, element }) =>
        (current.isFocused || element.contains(document.activeElement)) && shouldShowTableMenu(current.state, current.isEditable)
      }
      getReferencedVirtualElement={() => tableAnchor(editor)}
      options={ABOVE_THE_TABLE}
      className="bubble-menu table-menu"
    >
      {visible.map((action, index) => (
        <Fragment key={action.id}>
          {index > 0 && visible[index - 1].group !== action.group && <span className="bubble-divider" aria-hidden="true" />}
          <button
            type="button"
            className="bubble-button"
            data-active={active[action.id]}
            disabled={state ? !state.available[action.id] : false}
            data-tooltip={actionTooltip(action)}
            aria-label={actionTooltip(action)}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => action.run(editor.chain().focus()).run()}
          >
            <HugeiconsIcon icon={action.icon} size={16} strokeWidth={1.8} />
          </button>
        </Fragment>
      ))}
      <span className="bubble-divider" aria-hidden="true" />
      <CellStyleMenu editor={editor} background={state?.background} align={state?.align} />
    </BubbleMenu>
  );
}
