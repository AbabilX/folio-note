import { useEffect, useRef } from "react";
import { useAgentStore } from "../../../stores/agent-store";
import { AgentReply } from "./agent-reply";
import { EmptyThread } from "./empty-thread";
import { UserMessage } from "./user-message";

export function MessageList() {
  const messages = useAgentStore((state) => state.thread.messages);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages]);

  if (messages.length === 0) return <EmptyThread />;

  return (
    <div className="ap-messages">
      {messages.map((message) =>
        message.role === "user" ? <UserMessage key={message.id} message={message} /> : <AgentReply key={message.id} reply={message} />,
      )}
      <div ref={endRef} />
    </div>
  );
}
