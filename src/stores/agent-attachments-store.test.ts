import { beforeEach, describe, expect, test } from "bun:test";
import { pastedText } from "../features/agent-panel/model/attachments";
import { useAgentAttachmentsStore } from "./agent-attachments-store";

describe("agent attachments store", () => {
  beforeEach(() => useAgentAttachmentsStore.getState().clear());

  test("adds until the limit, then says why it refused", () => {
    const store = useAgentAttachmentsStore.getState();
    for (let count = 0; count < 10; count += 1) expect(store.add(pastedText(`paste ${count}`))).toBeNull();
    expect(store.add(pastedText("one too many"))).toContain("10");
    expect(useAgentAttachmentsStore.getState().items).toHaveLength(10);
  });

  test("removes one by id and clears all", () => {
    const store = useAgentAttachmentsStore.getState();
    const first = pastedText("a");
    store.add(first);
    store.add(pastedText("b"));
    store.remove(first.id);
    expect(useAgentAttachmentsStore.getState().items.map((item) => item.data)).toEqual(["b"]);
    store.clear();
    expect(useAgentAttachmentsStore.getState().items).toEqual([]);
  });
});
