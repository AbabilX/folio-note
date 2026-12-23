export type SaveOutcome = { kind: "saved" } | { kind: "replaced" } | { kind: "conflict"; newer: string };

interface PageSave {
  content: string;
  synced: { current: string };
  closing: boolean;
  save: (content: string, expected: string | null) => Promise<string | null>;
}

export async function savePageBody({ content, synced, closing, save }: PageSave): Promise<SaveOutcome> {
  const previous = synced.current;
  synced.current = content;
  try {
    const newer = await save(content, previous);
    if (newer === null) return { kind: "saved" };
    if (closing) {
      await save(content, null);
      return { kind: "replaced" };
    }
    synced.current = previous;
    return { kind: "conflict", newer };
  } catch (error) {
    synced.current = previous;
    throw error;
  }
}
