export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error";

interface SaveSchedulerOptions {
  delay: number;
  save: (content: string) => Promise<void>;
  onStatus: (status: SaveStatus) => void;
}

export function createSaveScheduler({ delay, save, onStatus }: SaveSchedulerOptions) {
  let pendingContent: string | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let storedContent: string | null = null;
  let saving = false;

  function remember(content: string) {
    storedContent = content;
  }

  async function flush() {
    if (timer) clearTimeout(timer);
    timer = null;
    if (pendingContent === null) return;
    const content = pendingContent;
    pendingContent = null;
    onStatus("saving");
    saving = true;
    try {
      await save(content);
      storedContent = content;
      onStatus(pendingContent === null ? "saved" : "pending");
    } catch {
      onStatus("error");
    } finally {
      saving = false;
    }
  }

  function schedule(content: string) {
    const nothingWaiting = pendingContent === null && timer === null && !saving;
    if (nothingWaiting && content === storedContent) return;
    pendingContent = content;
    onStatus("pending");
    if (timer) clearTimeout(timer);
    timer = setTimeout(flush, delay);
  }

  return { schedule, flush, remember };
}
