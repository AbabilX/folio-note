import type { Editor } from "@tiptap/react";
import { useEffect, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import { useToastStore } from "../../../stores/toast-store";
import { MenuLine, MenuRow } from "../../page-menu/menu/menu-row";
import { applyBlockChange, focusPage } from "../block-selection/apply-block-change";
import type { BlockRange } from "../block-selection/block-range";
import { pickedRange } from "../block-selection/block-selection-plugin";
import { colorBlocks } from "../block-selection/color-blocks";
import { runBlockCommand } from "../block-selection/run-block-command";
import { canTurnInto, TURN_KINDS, turnBlocksInto, type TurnKind } from "../block-selection/turn-into";
import { SLASH_ITEMS } from "../slash-menu/slash-items";
import { addLineBelowPick } from "./add-line";
import { menuActions, type MenuActionId } from "./block-menu-actions";
import { focusNextButton, menuKey } from "./block-menu-keys";
import type { BlockMenuRequest } from "./block-menu-request";
import { ColorRows } from "./color-rows";
import { useBlockMenuRequest } from "./use-block-menu";
import "../../page-menu/page-menu.css";

function runAction(editor: Editor, id: MenuActionId) {
  if (id === "add-below") return addLineBelowPick(editor.view);
  if (id !== "copy") return void runBlockCommand(editor.view, id);
  if (!document.execCommand("copy")) useToastStore.getState().show("Could not copy these blocks");
}

function OpenBlockMenu({ editor, range, request, onClose }: { editor: Editor; range: BlockRange; request: BlockMenuRequest; onClose: () => void }) {
  const { rect } = request;
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>({ x: rect.left, y: rect.top, height: rect.height + 4 }, { maxHeightLimit: 460 });
  const editable = editor.isEditable;
  const turnItems = editable && canTurnInto(range) ? SLASH_ITEMS.filter((item) => (TURN_KINDS as readonly string[]).includes(item.id)) : [];

  useEffect(() => popupRef.current?.focus(), [popupRef]);

  function run(action: () => unknown) {
    onClose();
    focusPage(editor.view);
    action();
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const key = menuKey(event.nativeEvent, editable, IS_MAC);
    if (!key) return;
    event.preventDefault();
    event.stopPropagation();
    if (key === "next" || key === "previous") focusNextButton(event.currentTarget, key === "next" ? 1 : -1);
    else run(() => key !== "close" && runBlockCommand(editor.view, key));
  }

  return createPortal(
    <div className="slash-menu block-menu" role="menu" aria-label="Block options" tabIndex={-1} style={hiddenStyle} ref={popupRef} onKeyDown={onKeyDown} onMouseDown={(event) => event.stopPropagation()}>
      {menuActions(editor.state, range, editable).map((action) => (
        <MenuRow key={action.id} icon={action.icon} label={action.title} shortcut={action.hint} danger={action.id === "delete"} onPick={() => run(() => runAction(editor, action.id))} />
      ))}
      {editable && <MenuLine />}
      {editable && <ColorRows range={range} onPick={(mark, color) => run(() => applyBlockChange(editor.view, colorBlocks(editor.state, range, mark, color)))} />}
      {turnItems.length > 0 && <div className="block-menu-label">Turn into</div>}
      {turnItems.map((item) => (
        <MenuRow key={item.id} icon={item.icon} label={item.title} onPick={() => run(() => applyBlockChange(editor.view, turnBlocksInto(editor.state, range, item.id as TurnKind)))} />
      ))}
    </div>,
    document.body,
  );
}

export function BlockMenu({ editor }: { editor: Editor }) {
  const { request, close } = useBlockMenuRequest(editor);
  const range = request && pickedRange(editor.state);
  if (!request || !range) return null;
  return <OpenBlockMenu editor={editor} range={range} request={request} onClose={close} />;
}
