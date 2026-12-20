import { beforeEach, describe, expect, test } from "bun:test";
import { useToastStore } from "./toast-store";

beforeEach(() => useToastStore.getState().hide());

describe("toast store", () => {
  test("a plain toast is not working", () => {
    useToastStore.getState().show("Saved");
    expect(useToastStore.getState().working).toBe(false);
  });

  test("a working toast starts with unknown progress", () => {
    useToastStore.getState().showWorking("Uploading a.pdf…");
    const state = useToastStore.getState();
    expect(state.message).toBe("Uploading a.pdf…");
    expect(state.working).toBe(true);
    expect(state.progress).toBeUndefined();
  });

  test("progress can be updated while it works", () => {
    useToastStore.getState().showWorking("Uploading 3 files…");
    useToastStore.getState().setProgress(1 / 3);
    expect(useToastStore.getState().progress).toBeCloseTo(1 / 3);
  });

  test("showing another toast or hiding clears the working state", () => {
    useToastStore.getState().showWorking("Uploading…");
    useToastStore.getState().setProgress(0.5);
    useToastStore.getState().show("Done");
    expect(useToastStore.getState().working).toBe(false);
    expect(useToastStore.getState().progress).toBeUndefined();
    useToastStore.getState().showWorking("Again…");
    useToastStore.getState().hide();
    expect(useToastStore.getState().working).toBe(false);
  });
});
