export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "conflict" | "error";
export type SaveResult = "saved" | "conflict";

export function hasUnsavedChanges(status: SaveStatus): boolean {
  return status !== "idle" && status !== "saved";
}

interface SaveSchedulerOptions {
  delay: number;
  save: (content: string) => Promise<SaveResult>;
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

  function stopTimer() {
    if (timer) clearTimeout(timer);
    timer = null;
  }

  function adopt(content: string) {
    stopTimer();
    pendingContent = null;
    storedContent = content;
    onStatus("saved");
  }

  function keepUnsaved(content: string, status: SaveStatus) {
    pendingContent ??= content;
    onStatus(status);
  }

  async function flush() {
    stopTimer();
    if (pendingContent === null) return;
    const content = pendingContent;
    pendingContent = null;
    onStatus("saving");
    saving = true;
    try {
      const result = await save(content);
      if (result === "conflict") return keepUnsaved(content, "conflict");
      storedContent = content;
      onStatus(pendingContent === null ? "saved" : "pending");
    } catch {
      keepUnsaved(content, "error");
    } finally {
      saving = false;
    }
  }

  function schedule(content: string) {
    const nothingWaiting = pendingContent === null && timer === null && !saving;
    if (nothingWaiting && content === storedContent) return;
    pendingContent = content;
    onStatus("pending");
    stopTimer();
    timer = setTimeout(flush, delay);
  }

  return { schedule, flush, remember, adopt };
}
