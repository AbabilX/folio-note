import { useCallback } from "react";
import { CoverArt } from "./cover-art";
import { CoverButtons } from "./cover-buttons";
import { CoverPicker } from "./cover-picker";
import { MIDDLE, type PageCover } from "./model/cover";
import { useCoverPicker } from "./use-cover-picker";
import { useReposition } from "./use-reposition";
import "./page-cover.css";

interface CoverFrameProps {
  cover: PageCover;
  locked: boolean;
  onSave: (cover: PageCover | undefined) => void;
  onUpload: () => void;
}

export function CoverFrame({ cover, locked, onSave, onUpload }: CoverFrameProps) {
  const picker = useCoverPicker();
  const focusSurface = useCallback((surface: HTMLDivElement | null) => surface?.focus(), []);
  const reposition = useReposition(cover.kind === "image" ? cover.y : MIDDLE, (y) => cover.kind === "image" && onSave({ ...cover, y }));
  const shown = cover.kind === "image" ? { ...cover, y: reposition.position } : cover;

  return (
    <div className="page-cover">
      <div className="page-cover-box" onKeyDown={reposition.onKeyDown}>
        <CoverArt cover={shown} imageRef={reposition.imageRef} />
        {reposition.active && (
          <div
            {...reposition.surfaceProps}
            ref={focusSurface}
            className="page-cover-surface"
            role="slider"
            tabIndex={0}
            aria-label="Cover position. Drag or use the arrow keys, Enter saves, Escape cancels"
            aria-orientation="vertical"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={reposition.position}
          >
            <span className="page-cover-hint">Drag to reposition</span>
          </div>
        )}
        {!locked && (
          <CoverButtons
            repositioning={reposition.active}
            canReposition={cover.kind === "image"}
            onChange={picker.open}
            onReposition={reposition.start}
            onRemove={() => onSave(undefined)}
            onSave={reposition.save}
            onCancel={reposition.cancel}
          />
        )}
      </div>
      {picker.anchor && (
        <CoverPicker
          anchor={picker.anchor}
          current={cover.kind === "gradient" ? cover.name : undefined}
          onGradient={(name) => onSave({ kind: "gradient", name })}
          onUpload={onUpload}
          onClose={picker.close}
        />
      )}
    </div>
  );
}
