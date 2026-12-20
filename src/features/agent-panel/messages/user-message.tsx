import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, Folder01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useState } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { useViewerStore } from "../../../stores/viewer-store";
import { contextChipLabel, contextKey } from "../model/selection-context";
import type { ContextItem, UserMessage as UserMessageData } from "../model/types";
import { RewindNotice } from "./rewind-notice";
import { UserAttachments } from "./user-attachments";
import { UserMessageActions } from "./user-message-actions";
import { UserMessageEditor } from "./user-message-editor";
import "../attachments/attachments.css";
import "./user-edit.css";

function itemIcon(kind?: string) {
  if (kind === "folder") return Folder01Icon;
  if (kind === "file") return File01Icon;
  return Note01Icon;
}

function openContextItem(item: ContextItem) {
  const tree = useTreeStore.getState();
  if (item.kind === "folder") {
    if (!tree.openFolders.includes(item.id)) tree.toggleFolder(item.id);
    tree.setTarget(item.id);
    return;
  }
  if (item.kind === "file") {
    const node = tree.nodes.find((entry) => entry.id === item.id);
    if (node?.attachment_id) useViewerStore.getState().openById(node.attachment_id);
    return;
  }
  tree.select(item.id);
}

export function UserMessage({ message }: { message: UserMessageData }) {
  const [editing, setEditing] = useState(false);
  if (editing) return <UserMessageEditor message={message} onClose={() => setEditing(false)} />;
  return (
    <div className="ap-user">
      <div className="ap-user-card">
        {message.context.length > 0 && (
          <div className="ap-user-context">
            {message.context.map((item) => {
              const label = contextChipLabel(item);
              return (
                <button
                  key={contextKey(item)}
                  type="button"
                  className="ap-user-context-item"
                  title={item.excerpt || label}
                  onClick={() => openContextItem(item)}
                >
                  <HugeiconsIcon icon={itemIcon(item.kind)} size={12} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}
        {message.attachments && message.attachments.length > 0 && <UserAttachments items={message.attachments} />}
        {message.text && <div className="ap-user-text">{message.text}</div>}
      </div>
      {message.rewind_notice && <RewindNotice withReview={false} />}
      <UserMessageActions message={message} onEdit={() => setEditing(true)} />
    </div>
  );
}
