import { TextColorIcon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Editor } from "@tiptap/react";
import { useState } from "react";
import { COLOR_NAMES, type ColorName } from "./color-names";
import "./text-colors.css";

type ColorMarkName = "textColor" | "highlight";

const ROWS: { mark: ColorMarkName; label: string }[] = [
  { mark: "textColor", label: "Text" },
  { mark: "highlight", label: "Background" },
];

function applyColor(editor: Editor, mark: ColorMarkName, color: ColorName | null) {
  const chain = editor.chain().focus();
  if (color) chain.setMark(mark, { color }).run();
  else chain.unsetMark(mark).run();
}

function ColorRow({ editor, mark, label }: { editor: Editor; mark: ColorMarkName; label: string }) {
  const active = editor.getAttributes(mark).color as string | undefined;
  return (
    <div className="color-row" role="group" aria-label={`${label} colour`}>
      <span className="color-row-label">{label}</span>
      <button type="button" className="color-swatch color-swatch-none" title="Default" onClick={() => applyColor(editor, mark, null)} />
      {COLOR_NAMES.map((color) => (
        <button
          key={color}
          type="button"
          className={`color-swatch color-swatch-${mark}`}
          data-color={color}
          data-active={active === color}
          title={`${label}: ${color}`}
          aria-label={`${label}: ${color}`}
          onClick={() => applyColor(editor, mark, color)}
        />
      ))}
    </div>
  );
}

export function ColorPaletteButton({ editor }: { editor: Editor }) {
  const [open, setOpen] = useState(false);
  return (
    <span className="color-picker" onMouseDown={(event) => event.preventDefault()}>
      <button
        type="button"
        className="bubble-button"
        data-active={open}
        title="Text and background colour"
        aria-label="Text and background colour"
        onClick={() => setOpen(!open)}
      >
        <HugeiconsIcon icon={TextColorIcon} size={16} strokeWidth={1.8} />
      </button>
      {open && (
        <div className="color-palette">
          {ROWS.map((row) => (
            <ColorRow key={row.mark} editor={editor} mark={row.mark} label={row.label} />
          ))}
        </div>
      )}
    </span>
  );
}
