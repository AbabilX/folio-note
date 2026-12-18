import { useEffect, type MouseEvent, type RefObject } from "react";
import { createPortal } from "react-dom";
import { HugeiconsIcon } from "@hugeicons/react";
import { Delete02Icon, Download04Icon, TextAlignCenterIcon, TextAlignLeftIcon, TextAlignRightIcon, TextIcon, ZoomInIcon } from "@hugeicons/core-free-icons";
import { usePopupPosition } from "../../../lib/popup-position/use-popup-position";
import type { ImageAlign } from "../attachment-node/attachment-markdown";
import type { WidthPreset } from "../image-block/image-size";
import { MenuRow } from "./menu-row";
import "./attachment-menu.css";

export interface ImageMenuActions {
  align: ImageAlign | null;
  onPreset: (preset: WidthPreset) => void;
  onAlign: (align: ImageAlign) => void;
  onCaption: () => void;
}

interface AttachmentMenuProps {
  at: { x: number; y: number };
  image?: ImageMenuActions;
  onOpen: () => void;
  onSave: () => void;
  onDelete?: () => void;
  onClose: () => void;
}

const PRESETS: { preset: WidthPreset; label: string }[] = [
  { preset: "quarter", label: "25%" },
  { preset: "half", label: "50%" },
  { preset: "original", label: "100%" },
  { preset: "full", label: "Full width" },
];

const ALIGNMENTS = [
  { align: "left", label: "Align left", icon: TextAlignLeftIcon },
  { align: "center", label: "Align center", icon: TextAlignCenterIcon },
  { align: "right", label: "Align right", icon: TextAlignRightIcon },
] as const;

const keepFocus = (event: MouseEvent) => event.preventDefault();

function useCloseOnOutside(menuRef: RefObject<HTMLElement | null>, onClose: () => void) {
  useEffect(() => {
    const closeOnOutside = (event: Event) => !menuRef.current?.contains(event.target as Node) && onClose();
    const closeOnEscape = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("blur", onClose);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("blur", onClose);
    };
  }, [menuRef, onClose]);
}

function ImageSection({ image, run }: { image: ImageMenuActions; run: (action: () => void) => void }) {
  const current = image.align ?? "left";
  return (
    <>
      <div className="am-chips" role="group" aria-label="Image size">
        {PRESETS.map(({ preset, label }) => (
          <button key={preset} type="button" role="menuitem" onClick={() => run(() => image.onPreset(preset))} title={preset === "original" ? "Original size" : label}>
            {label}
          </button>
        ))}
      </div>
      <div className="am-chips" role="group" aria-label="Image position">
        {ALIGNMENTS.map((item) => (
          <button key={item.align} type="button" role="menuitemradio" aria-checked={current === item.align} aria-label={item.label} title={item.label} className={current === item.align ? "is-active" : ""} onClick={() => run(() => image.onAlign(item.align))}>
            <HugeiconsIcon icon={item.icon} size={15} strokeWidth={1.8} />
          </button>
        ))}
      </div>
      <MenuRow icon={TextIcon} label="Edit caption" onClick={() => run(image.onCaption)} />
      <div className="am-line" />
    </>
  );
}

export function AttachmentMenu({ at, image, onOpen, onSave, onDelete, onClose }: AttachmentMenuProps) {
  const { popupRef, hiddenStyle } = usePopupPosition<HTMLDivElement>(at);
  useCloseOnOutside(popupRef, onClose);

  function run(action: () => void) {
    onClose();
    action();
  }

  return createPortal(
    <div ref={popupRef} className="am-menu" role="menu" style={hiddenStyle} onMouseDown={keepFocus} onContextMenu={keepFocus}>
      {image && <ImageSection image={image} run={run} />}
      <MenuRow icon={ZoomInIcon} label="Open" onClick={() => run(onOpen)} />
      <MenuRow icon={Download04Icon} label="Save to computer" onClick={() => run(onSave)} />
      {onDelete && <MenuRow icon={Delete02Icon} label="Delete" danger onClick={() => run(onDelete)} />}
    </div>,
    document.body,
  );
}
