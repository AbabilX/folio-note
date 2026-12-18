import { useAgentAttachmentsStore } from "../../../stores/agent-attachments-store";
import { useToastStore } from "../../../stores/toast-store";
import { pastedText } from "../model/attachments";
import { readAttachment } from "../model/read-attachment";

function report(message: string) {
  useToastStore.getState().show(message);
}

export async function addFiles(files: File[]): Promise<void> {
  for (const file of files) {
    try {
      const problem = useAgentAttachmentsStore.getState().add(await readAttachment(file));
      if (problem) return report(problem);
    } catch (error) {
      report(error instanceof Error ? error.message : String(error));
    }
  }
}

export function addPastedText(text: string): void {
  const problem = useAgentAttachmentsStore.getState().add(pastedText(text));
  if (problem) report(problem);
}

export function clipboardFiles(data: DataTransfer): File[] {
  if (data.files.length > 0) return Array.from(data.files);
  return Array.from(data.items)
    .filter((item) => item.kind === "file")
    .map((item) => item.getAsFile())
    .filter((file): file is File => file !== null);
}

export function carriesFiles(types: readonly string[]): boolean {
  return types.includes("Files");
}
