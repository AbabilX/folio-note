import { randomUUID } from "node:crypto";
import type { SDKUserMessage } from "@anthropic-ai/claude-agent-sdk";
import type { ContentBlockParam } from "./content";

export class Inbox {
  private queue: SDKUserMessage[] = [];
  private wake: (() => void) | null = null;

  async *messages(): AsyncGenerator<SDKUserMessage> {
    for (;;) {
      while (this.queue.length) yield this.queue.shift()!;
      await new Promise<void>((resolve) => (this.wake = resolve));
    }
  }

  push(content: ContentBlockParam[]): string {
    const uuid = randomUUID();
    this.queue.push({
      type: "user",
      uuid,
      message: { role: "user", content },
      parent_tool_use_id: null,
    } as SDKUserMessage);
    this.wake?.();
    this.wake = null;
    return uuid;
  }
}
