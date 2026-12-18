import { beforeEach, describe, expect, test } from "bun:test";
import { useLockStore } from "../lock-store";

beforeEach(() => {
  useLockStore.setState({ gate: "open", enabled: false, appMounted: true });
});

describe("lockNow", () => {
  test("does nothing while the PIN lock is off", () => {
    expect(useLockStore.getState().lockNow()).toBe(false);
    expect(useLockStore.getState().gate).toBe("open");
  });

  test("locks again but keeps the app mounted behind the lock", () => {
    useLockStore.setState({ enabled: true });
    expect(useLockStore.getState().lockNow()).toBe(true);
    expect(useLockStore.getState().gate).toBe("locked");
    expect(useLockStore.getState().appMounted).toBe(true);
  });

  test("unlock opens the app", () => {
    useLockStore.setState({ enabled: true, gate: "locked", appMounted: false });
    useLockStore.getState().unlock();
    expect(useLockStore.getState().gate).toBe("open");
    expect(useLockStore.getState().appMounted).toBe(true);
  });
});
