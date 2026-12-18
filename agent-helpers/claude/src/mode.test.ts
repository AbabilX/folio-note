import { describe, expect, test } from "bun:test";
import { applyAccessMode } from "./mode";
import { state } from "./state";

const lines: string[] = [];
process.stdout.write = ((text: string) => (lines.push(text), true)) as never;
const events = () => lines.map((line) => JSON.parse(line));

function fakeQuery(answer: (mode: string) => Promise<unknown>) {
  const asked: string[] = [];
  state.query = { setPermissionMode: (mode: string) => (asked.push(mode), answer(mode)) } as never;
  return asked;
}

describe("switching the access mode", () => {
  test("asks the SDK for its mode and reports the session", async () => {
    lines.length = 0;
    const asked = fakeQuery(async (mode) => ({ mode }));
    await applyAccessMode("accept_edits");
    expect(asked).toEqual(["acceptEdits"]);
    expect(state.accessMode).toBe("accept_edits");
    expect(events().at(-1)).toMatchObject({ type: "session_updated", session: { access_mode: "accept_edits" } });
  });

  test("records the mode Claude Code really took", async () => {
    fakeQuery(async () => ({ mode: "default" }));
    await applyAccessMode("plan");
    expect(state.accessMode).toBe("manual");
  });

  test("auto stays auto with Folio Note's own rule when Claude Code has no auto mode", async () => {
    fakeQuery(async () => ({ mode: "default" }));
    await applyAccessMode("auto");
    expect(state.accessMode).toBe("auto");
  });

  test("a refused mode keeps the old one and says why", async () => {
    lines.length = 0;
    state.accessMode = "manual";
    fakeQuery(async () => {
      throw new Error("bypass is disabled by policy");
    });
    await applyAccessMode("bypass");
    expect(state.accessMode).toBe("manual");
    expect(events().some((event) => event.type === "notice" && event.text.includes("disabled by policy"))).toBe(true);
    state.query = null;
  });
});
