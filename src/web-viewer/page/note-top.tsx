import { Note01Icon } from "@hugeicons/core-free-icons";
import type { ReactNode } from "react";
import { CoverArt } from "../../features/editor/page-cover/cover-art";
import type { PageCover } from "../../features/editor/page-cover/model/cover";
import { TitleField } from "../../features/editor/page-title/title-field";
import { iconFromValue } from "../../features/node-icon/model/parse-icon";
import { NodeIcon } from "../../features/node-icon/node-icon";

interface NoteTopProps {
  title: string;
  icon: string;
  cover?: PageCover;
  children: ReactNode;
}

const noChange = () => {};

export function NoteTop({ title, icon, cover, children }: NoteTopProps) {
  return (
    <>
      {cover && (
        <div className="page-cover">
          <div className="page-cover-box">
            <CoverArt cover={cover} />
          </div>
        </div>
      )}
      <div className="page-column">
        <div className="page-title">
          {icon && (
            <div className="page-icon-wrap">
              <span className="page-icon">
                <NodeIcon icon={iconFromValue(icon, Note01Icon)} size={46} strokeWidth={1.3} emojiClassName="" />
              </span>
            </div>
          )}
          <TitleField title={title} locked onChange={noChange} onEnter={noChange} />
        </div>
        {children}
      </div>
    </>
  );
}
