import type { HelperStart } from "./types";

export type ForkSession = (sessionId: string, options: { dir?: string; upToMessageId?: string }) => Promise<{ sessionId: string }>;

export async function resumeTarget(start: HelperStart, fork: ForkSession): Promise<string | null> {
  if (!start.fork_at) return start.resume;
  if (!start.resume) throw new Error("Claude Code could not rewind: there is no conversation to rewind.");
  try {
    const forked = await fork(start.resume, { dir: start.cwd, upToMessageId: start.fork_at });
    return forked.sessionId;
  } catch (error) {
    throw new Error(`Claude Code could not rewind this conversation: ${String((error as Error)?.message ?? error)}`);
  }
}
