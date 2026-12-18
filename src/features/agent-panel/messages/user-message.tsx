import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import { useTreeStore } from "../../../stores/tree-store";
import { contextChipLabel, contextKey } from "../model/selection-context";
import type { UserMessage as UserMessageData } from "../model/types";
import { UserAttachments } from "./user-attachments";
import "../attachments/attachments.css";

export function UserMessage({ message }: { message: UserMessageData }) {
  const select = useTreeStore((state) => state.select);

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
                  onClick={() => select(item.id)}
                >
                  <HugeiconsIcon icon={item.kind === "file" ? File01Icon : Note01Icon} size={12} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        )}
        {message.attachments && message.attachments.length > 0 && <UserAttachments items={message.attachments} />}
        {message.text && <div className="ap-user-text">{message.text}</div>}
      </div>
    </div>
  );
}
