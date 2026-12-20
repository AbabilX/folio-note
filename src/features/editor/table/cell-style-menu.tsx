import { PaintBucketIcon, TextAlignCenterIcon, TextAlignLeftIcon, TextAlignRightIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { ChainedCommands, Editor } from "@tiptap/react";
import { useCallback, useRef, useState } from "react";
import { useDismiss } from "../../agent-panel/shared/use-dismiss";
import { COLOR_NAMES } from "../text-color/color-names";
import "../text-color/text-colors.css";
import { setCellAlign, setCellBackground, type CellAlign } from "./cell-style";

const ALIGN_BUTTONS: { align: CellAlign; label: string; icon: typeof TextAlignLeftIcon }[] = [
  { align: "left", label: "Align left", icon: TextAlignLeftIcon },
  { align: "center", label: "Align center", icon: TextAlignCenterIcon },
  { align: "right", label: "Align right", icon: TextAlignRightIcon },
];

interface CellStyleMenuProps {
  editor: Editor;
  background: unknown;
  align: unknown;
}

export function CellStyleMenu({ editor, background, align }: CellStyleMenuProps) {
  const [open, setOpen] = useState(false);
  const pickerRef = useRef<HTMLSpanElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(pickerRef, open, close);

  function apply(chain: ChainedCommands) {
    chain.run();
    close();
  }

  return (
    <span ref={pickerRef} className="color-picker" onMouseDown={(event) => event.preventDefault()}>
      <button type="button" className="bubble-button" data-active={open} data-tooltip="Cell colour and alignment" aria-label="Cell colour and alignment" onClick={() => setOpen(!open)}>
        <HugeiconsIcon icon={PaintBucketIcon} size={16} strokeWidth={1.8} />
      </button>
      {open && (
        <div className="color-palette cell-palette">
          <div className="color-row" role="group" aria-label="Cell background">
            <span className="color-row-label">Background</span>
            <button type="button" className="color-swatch color-swatch-none" data-tooltip="Default background" aria-label="Default background" onClick={() => apply(setCellBackground(editor.chain().focus(), null))} />
            {COLOR_NAMES.map((color) => (
              <button
                key={color}
                type="button"
                className="color-swatch color-swatch-highlight"
                data-color={color}
                data-active={background === color}
                data-tooltip={`Background: ${color}`}
                aria-label={`Background: ${color}`}
                onClick={() => apply(setCellBackground(editor.chain().focus(), color))}
              />
            ))}
          </div>
          <div className="color-row" role="group" aria-label="Cell alignment">
            <span className="color-row-label">Align</span>
            {ALIGN_BUTTONS.map((item) => (
              <button
                key={item.align}
                type="button"
                className="bubble-button"
                data-active={align === item.align}
                data-tooltip={item.label}
                aria-label={item.label}
                onClick={() => apply(setCellAlign(editor.chain().focus(), align === item.align ? null : item.align))}
              >
                <HugeiconsIcon icon={item.icon} size={16} strokeWidth={1.8} />
              </button>
            ))}
          </div>
        </div>
      )}
    </span>
  );
}
