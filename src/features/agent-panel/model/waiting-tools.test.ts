import { expect, test } from "bun:test";
import type { ReplyPart } from "./types";
import { waitingToolIds } from "./waiting-tools";

const asked = (id: string, answer: string) => ({ type: "permission", answer, request: { request_id: `r-${id}`, tool: { id }, options: [] } }) as unknown as ReplyPart;

test("a step waits only while its question has no answer", () => {
  expect([...waitingToolIds([asked("a", ""), asked("b", "allow_once"), asked("c", "withdrawn")])]).toEqual(["a"]);
  expect(waitingToolIds([]).size).toBe(0);
});
