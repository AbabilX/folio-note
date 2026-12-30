import type { FolderContents } from "../document/folder-items";
import type { ShareDays, SharePreview } from "../model/share-api";
import { allBlockers } from "../model/share-text";
import { DaysChoice } from "./days-choice";
import { WhatIsSent } from "./what-is-sent";

export interface FirstShareProps {
  name: string;
  preview: SharePreview | null;
  isFolder?: boolean;
  folder?: FolderContents | null;
  days: ShareDays;
  onDays: (days: ShareDays) => void;
  onShare: () => void;
}

export function FirstShare({ name, preview, isFolder, folder, days, onDays, onShare }: FirstShareProps) {
  const canShare = preview !== null && allBlockers(preview, folder?.items.length).length === 0;
  const kind = isFolder ? "folder" : "page";

  return (
    <>
      <ul className="share-text share-list">
        <li>A copy of {isFolder ? "this folder, with the pages and files listed below," : "this page and its files"} goes to AbabilX. Your other notes stay on this computer.</li>
        <li>Anyone with the link can read it, and sees your name{name && ` (${name})`}.</li>
        <li>It is not encrypted: AbabilX could read it.</li>
        <li>It is deleted by itself after {days} days. You can turn it off sooner.</li>
        <li>The place and camera are taken out of JPEG, PNG and WebP pictures. Other files are sent as they are.</li>
      </ul>
      <WhatIsSent preview={preview} folder={folder} />
      <DaysChoice days={days} onChoose={onDays} />
      <div className="share-actions">
        <button type="button" className="cd-button share-main" autoFocus disabled={!canShare} onClick={onShare}>
          Share {kind}
        </button>
      </div>
    </>
  );
}
