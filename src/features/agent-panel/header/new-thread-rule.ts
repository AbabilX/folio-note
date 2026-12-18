type ThreadState = { running: boolean; messageCount: number };

export function canStartNewThread({ running, messageCount }: ThreadState): boolean {
  return !running && messageCount > 0;
}

export function newThreadHint({ running, messageCount }: ThreadState): string {
  if (!running && messageCount === 0) return "You're already in a new thread";
  return "New thread";
}
