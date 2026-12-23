type Flush = () => Promise<void>;

const waiting = new Set<Flush>();

export function registerPendingSave(flush: Flush): () => void {
  waiting.add(flush);
  return () => void waiting.delete(flush);
}

export async function flushPendingSaves(): Promise<void> {
  await Promise.all([...waiting].map((flush) => flush()));
}
