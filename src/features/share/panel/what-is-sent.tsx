import { leftOutText, type FolderContents } from "../document/folder-items";
import type { SharePreview } from "../model/share-api";
import { allBlockers, filesText, folderFilesText } from "../model/share-text";
import { FolderList } from "./folder-list";

interface WhatIsSentProps {
  preview: SharePreview | null;
  folder?: FolderContents | null;
}

/** What goes out, its size, and why it is too much if it is. */
export function WhatIsSent({ preview, folder }: WhatIsSentProps) {
  if (!preview && !folder) return null;
  const problems = allBlockers(preview, folder?.items.length);
  const leftOut = folder && leftOutText(folder.leftOut);

  return (
    <>
      {folder && <FolderList items={folder.items} />}
      {preview && (
        <div className="share-line">
          <span className="share-line-label">What is sent</span>
          <span>{folder ? folderFilesText(preview.files, preview.bytes) : `This page. ${filesText(preview.files, preview.bytes)}`}</span>
        </div>
      )}
      {leftOut && <p className="share-text share-text-quiet share-left-out">{leftOut}</p>}
      {problems.length > 0 && (
        <ul className="share-problem share-list" role="alert">
          {problems.map((problem, index) => (
            <li key={index}>{problem}</li>
          ))}
        </ul>
      )}
    </>
  );
}
