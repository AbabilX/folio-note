export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

interface SaveSchedulerOptions {
  delay: number;
  save: (content: string) => Promise<void>;
  onStatus: (status: SaveStatus) => void;
}

export function createSaveScheduler({ delay, save, onStatus }: SaveSchedulerOptions) {
  let pendingContent: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  async function flush() {
    if (timer) clearTimeout(timer);
    timer = null;
    if (pendingContent === null) return;
    const content = pendingContent;
    pendingContent = null;
    onStatus("saving");
    try {
      await save(content);
      onStatus(pendingContent === null ? "saved" : "pending");
    } catch {
      onStatus("error");
    }
  }

  function schedule(content: string) {
    pendingContent = content;
    onStatus("pending");
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, delay);
  }

  return { schedule, flush };
}
