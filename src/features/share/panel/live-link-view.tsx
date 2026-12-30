import { useState } from "react";
import { LiquidFill } from "../../../components/liquid-fill";
import { useToastStore } from "../../../stores/toast-store";
import { openExternalLink } from "../../editor/link-card/open-external-link";
import { lastEditedLabel } from "../../page-menu/model/relative-time";
import type { FolderContents } from "../document/folder-items";
import type { LiveLink, ShareDays, SharePreview } from "../model/share-api";
import { allBlockers, endText } from "../model/share-text";
import { DaysChoice } from "./days-choice";
import { TurnOff } from "./turn-off";
import { WhatIsSent } from "./what-is-sent";

export interface LiveLinkViewProps {
  link: LiveLink;
  preview: SharePreview | null;
  isFolder?: boolean;
  folder?: FolderContents | null;
  days: ShareDays;
  isBusy: boolean;
  onDays: (days: ShareDays) => void;
  onUpdate: () => void;
  onTurnOff: () => void;
}

export function LiveLinkView({ link, preview, isFolder, folder, days, isBusy, onDays, onUpdate, onTurnOff }: LiveLinkViewProps) {
  const [copied, setCopied] = useState(false);
  const canUpdate = !isBusy && preview !== null && allBlockers(preview, folder?.items.length).length === 0;
  const kind = isFolder ? "folder" : "page";

  async function copy() {
    try {
      await navigator.clipboard.writeText(link.url);
      setCopied(true);
    } catch {
      useToastStore.getState().show("Could not copy the link");
    }
  }

  return (
    <>
      <div className="share-link">
        <input className="share-address" readOnly aria-label="Link" value={link.url} onFocus={(event) => event.target.select()} />
        <button type="button" className="cd-button share-main" autoFocus onClick={() => void copy()}>
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" className="cd-button" onClick={() => openExternalLink(link.url)}>
          Open
        </button>
      </div>
      <p className="share-text">Anyone with the link can read this {kind} until {endText(link.expires_at, Date.now())}. Then it is deleted.</p>
      <DaysChoice days={days} disabled={isBusy} onChoose={onDays} />
      <WhatIsSent preview={preview} folder={folder} />
      <p className="share-text share-text-quiet">Readers see the {kind} as you sent it {lastEditedLabel(link.updated_at, Date.now())}. What you write now stays here until you update the link.</p>
      <div className="share-actions">
        {isBusy && <LiquidFill size="sm" label="Changing the link" />}
        <TurnOff disabled={isBusy} onTurnOff={onTurnOff} />
        <button type="button" className="cd-button" disabled={!canUpdate} onClick={onUpdate}>
          Update link
        </button>
      </div>
    </>
  );
}
