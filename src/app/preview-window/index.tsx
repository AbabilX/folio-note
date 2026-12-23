import type { MouseEvent } from "react";
import { LiquidFill } from "../../components/liquid-fill";
import { openExternalLink } from "../../features/editor/link-card/open-external-link";
import { VersionPreview } from "../../features/page-menu/history/version-preview";
import { usePreview } from "./use-preview";
import "../../components/center-dialog/dialog-buttons.css";
import "./preview-window.css";

// Links never navigate this window: web links open in the system browser on
// click, anything else (folio:, javascript:, file:) does nothing.
function keepLinksOutside(event: MouseEvent) {
  const link = (event.target as HTMLElement).closest?.("a[href]");
  if (!link) return;
  event.preventDefault();
  event.stopPropagation();
  openExternalLink(link.getAttribute("href") ?? "");
}

export function PreviewWindow() {
  const view = usePreview();
  const { preview } = view;

  return (
    <div className="pv">
      <header className="pv-head" data-tauri-drag-region>
        <span className="pv-badge">Preview</span>
        <h1 className="pv-title" data-tauri-drag-region>{preview?.title ?? ""}</h1>
      </header>
      <div className="pv-body" onClickCapture={keepLinksOutside}>
        {preview ? <VersionPreview content={preview.content} /> : !view.problem && (
            <div className="pv-loading">
              <LiquidFill size="md" label="Opening preview" />
            </div>
          )}
      </div>
      <footer className="pv-foot">
        {view.problem && <span className="pv-problem">{view.problem}</span>}
        <label className="pv-space">
          Save in
          <select value={view.spaceId ?? ""} disabled={!preview || view.saving} onChange={(event) => view.setSpaceId(Number(event.target.value))}>
            {view.spaces.map((space) => (
              <option key={space.id} value={space.id}>
                {space.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="cd-button" onClick={view.close}>
          Close
        </button>
        <button type="button" className="cd-button pv-save" disabled={!preview || view.spaceId === null || view.saving} onClick={() => void view.save()}>
          {view.saving ? <LiquidFill size="sm" label="Saving" /> : "Save to Folio"}
        </button>
      </footer>
    </div>
  );
}
