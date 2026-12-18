import { HugeiconsIcon } from "@hugeicons/react";
import { File01Icon, Note01Icon } from "@hugeicons/core-free-icons";
import type { UserMessage as UserMessageData } from "../model/types";

export function UserMessage({ message }: { message: UserMessageData }) {
  return (
    <div className="ap-user">
      {message.context.length > 0 && (
        <div className="ap-user-context">
          {message.context.map((item) => (
            <span key={item.id} className="ap-user-context-item">
              <HugeiconsIcon icon={item.kind === "file" ? File01Icon : Note01Icon} size={12} strokeWidth={1.7} />
              {item.title || "Untitled"}
            </span>
          ))}
        </div>
      )}
      <div className="ap-user-bubble">{message.text}</div>
    </div>
  );
}
