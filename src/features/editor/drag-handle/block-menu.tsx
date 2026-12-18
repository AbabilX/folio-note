import { Copy01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import { runSlashItem } from "../slash-menu/slash-commands";
import { SLASH_ITEMS, type SlashItemId } from "../slash-menu/slash-items";
import { BLOCK_MENU_EVENT, type BlockMenuRequest } from "./handle-view";

const TURN_INTO: SlashItemId[] = ["text", "heading1", "heading2", "heading3", "bullet", "numbered", "todo", "quote", "code", "callout"];

function duplicateBlock(editor: Editor, pos: number) {
  const node = editor.state.doc.nodeAt(pos);
  if (node) editor.chain().focus().insertContentAt(pos + node.nodeSize, node.toJSON()).run();
}

function deleteBlock(editor: Editor, pos: number) {
  const node = editor.state.doc.nodeAt(pos);
  if (node) editor.chain().focus().deleteRange({ from: pos, to: pos + node.nodeSize }).run();
}

function turnInto(editor: Editor, pos: number, id: SlashItemId) {
  editor.chain().focus().setTextSelection(pos + 1).run();
  runSlashItem(editor, { from: pos + 1, to: pos + 1 }, id, () => undefined);
}

function MenuRow({ icon, title, onPick }: { icon: IconSvgElement; title: string; onPick: () => void }) {
  return (
    <button type="button" className="slash-menu-item" onClick={onPick}>
      <span className="slash-menu-icon">
        <HugeiconsIcon icon={icon} size={17} strokeWidth={1.6} />
      </span>
      <span className="slash-menu-title">{title}</span>
    </button>
  );
}

export function BlockMenu({ editor }: { editor: Editor }) {
  const [request, setRequest] = useState<BlockMenuRequest | null>(null);

  useEffect(() => {
    const dom = editor.view.dom;
    const show = (event: Event) => setRequest((event as CustomEvent<BlockMenuRequest>).detail);
    const close = () => setRequest(null);
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && close();
    dom.addEventListener(BLOCK_MENU_EVENT, show);
    window.addEventListener("mousedown", close);
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      dom.removeEventListener(BLOCK_MENU_EVENT, show);
      window.removeEventListener("mousedown", close);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [editor]);

  if (!request || !editor.state.doc.nodeAt(request.pos)) return null;
  return <OpenBlockMenu editor={editor} request={request} onDone={() => setRequest(null)} />;
}

function OpenBlockMenu({ editor, request, onDone }: { editor: Editor; request: BlockMenuRequest; onDone: () => void }) {
  const anchor = { x: request.rect.left, y: request.rect.top, height: request.rect.height + 4 };
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(anchor, { maxHeightLimit: 360 });
  const node = editor.state.doc.nodeAt(request.pos);
  const pick = (action: () => void) => () => {
    action();
    onDone();
  };
  const choices = node?.isTextblock ? SLASH_ITEMS.filter((item) => TURN_INTO.includes(item.id)) : [];

  return (
    <div className="slash-menu block-menu" style={hiddenStyle} ref={popupRef} onMouseDown={(event) => event.stopPropagation()}>
      <MenuRow icon={Copy01Icon} title="Duplicate" onPick={pick(() => duplicateBlock(editor, request.pos))} />
      <MenuRow icon={Delete02Icon} title="Delete" onPick={pick(() => deleteBlock(editor, request.pos))} />
      {choices.length > 0 && <div className="block-menu-label">Turn into</div>}
      {choices.map((item) => (
        <MenuRow key={item.id} icon={item.icon} title={item.title} onPick={pick(() => turnInto(editor, request.pos, item.id))} />
      ))}
    </div>
  );
}
