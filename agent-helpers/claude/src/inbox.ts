import { randomUUID } from "node:crypto";
import type { SDKUserMessage } from "@anthropic-ai/claude-agent-sdk";

export class Inbox {
  private queue: SDKUserMessage[] = [];
  private wake: (() => void) | null = null;

  async *messages(): AsyncGenerator<SDKUserMessage> {
    for (;;) {
      while (this.queue.length) yield this.queue.shift()!;
      await new Promise<void>((resolve) => (this.wake = resolve));
    }
  }

  push(text: string): void {
    this.queue.push({
      type: "user",
      uuid: randomUUID(),
      message: { role: "user", content: [{ type: "text", text }] },
      parent_tool_use_id: null,
    } as SDKUserMessage);
    this.wake?.();
    this.wake = null;
  }
}
