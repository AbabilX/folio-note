import { describe, expect, test } from "bun:test";
import { resumeTarget, type ForkSession } from "./rewind";
import type { HelperStart } from "./types";

const base: HelperStart = { cwd: "/work", claude_path: "/c", resume: "old", mcp_servers: [], system_prompt: "p" };

function fakeFork(result: string | Error) {
  const calls: { sessionId: string; dir?: string; upToMessageId?: string }[] = [];
  const fork: ForkSession = async (sessionId, options) => {
    calls.push({ sessionId, ...options });
    if (result instanceof Error) throw result;
    return { sessionId: result };
  };
  return { fork, calls };
}

describe("rewind", () => {
  test("without a fork point the old session is resumed as before", async () => {
    const { fork, calls } = fakeFork("new");
    expect(await resumeTarget(base, fork)).toBe("old");
    expect(await resumeTarget({ ...base, resume: null }, fork)).toBeNull();
    expect(calls).toEqual([]);
  });

  test("a fork point forks the session there and resumes the fork", async () => {
    const { fork, calls } = fakeFork("forked-1");
    expect(await resumeTarget({ ...base, fork_at: "a2" }, fork)).toBe("forked-1");
    expect(calls).toEqual([{ sessionId: "old", dir: "/work", upToMessageId: "a2" }]);
  });

  test("a fork point with nothing to resume is refused", async () => {
    const { fork } = fakeFork("x");
    await expect(resumeTarget({ ...base, resume: null, fork_at: "a2" }, fork)).rejects.toThrow(/rewind/);
  });

  test("a failed fork is reported as a rewind failure", async () => {
    const { fork } = fakeFork(new Error("Session not found"));
    await expect(resumeTarget({ ...base, fork_at: "a2" }, fork)).rejects.toThrow(/could not rewind.*Session not found/i);
  });
});
