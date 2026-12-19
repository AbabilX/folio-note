import { beforeEach, describe, expect, test } from "bun:test";
import { canGoBack, canGoForward, useNavHistoryStore } from "./nav-history-store";

describe("useNavHistoryStore", () => {
  beforeEach(() => {
    useNavHistoryStore.getState().reset();
  });

  test("records visits and navigates back and forward without dropping forward stack", () => {
    const store = useNavHistoryStore.getState();
    store.visit(1, 10);
    store.visit(1, 20);
    store.visit(2, 30);

    expect(canGoBack(useNavHistoryStore.getState())).toBe(true);
    expect(canGoForward(useNavHistoryStore.getState())).toBe(false);

    const prev = useNavHistoryStore.getState().goBack(() => true);
    expect(prev).toEqual({ spaceId: 1, pageId: 20 });
    // Visiting the restored page again must be a no-op so forward history stays intact.
    useNavHistoryStore.getState().visit(1, 20);
    expect(canGoForward(useNavHistoryStore.getState())).toBe(true);

    const next = useNavHistoryStore.getState().goForward(() => true);
    expect(next).toEqual({ spaceId: 2, pageId: 30 });
    expect(canGoForward(useNavHistoryStore.getState())).toBe(false);
  });

  test("truncates forward entries when visiting a new page after going back", () => {
    const store = useNavHistoryStore.getState();
    store.visit(1, 1);
    store.visit(1, 2);
    store.visit(1, 3);
    store.goBack(() => true);
    store.visit(1, 4);

    expect(useNavHistoryStore.getState().entries).toEqual([
      { spaceId: 1, pageId: 1 },
      { spaceId: 1, pageId: 2 },
      { spaceId: 1, pageId: 4 },
    ]);
    expect(canGoForward(useNavHistoryStore.getState())).toBe(false);
  });

  test("skips deleted or unavailable pages when stepping back or forward", () => {
    const store = useNavHistoryStore.getState();
    store.visit(1, 1);
    store.visit(1, 2);
    store.visit(1, 3);

    const target = store.goBack((entry) => entry.pageId !== 2);
    expect(target).toEqual({ spaceId: 1, pageId: 1 });

    const none = store.goBack(() => true);
    expect(none).toBeNull();
  });

  test("deduplicates consecutive identical visits and bounds history length", () => {
    const store = useNavHistoryStore.getState();
    store.visit(1, 5);
    store.visit(1, 5);
    expect(useNavHistoryStore.getState().entries).toHaveLength(1);

    for (let id = 1; id <= 130; id += 1) {
      store.visit(1, id);
    }
    expect(useNavHistoryStore.getState().entries).toHaveLength(100);
    expect(useNavHistoryStore.getState().entries[0]).toEqual({ spaceId: 1, pageId: 31 });
  });
});
