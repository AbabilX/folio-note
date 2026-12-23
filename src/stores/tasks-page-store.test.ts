import { beforeEach, describe, expect, test } from "bun:test";
import { useFileMapStore } from "./file-map-store";
import { useTasksPageStore } from "./tasks-page-store";
import { useTreeStore } from "./tree-store";

const state = () => useTasksPageStore.getState();

beforeEach(() => {
  useTasksPageStore.setState({ open: false, scope: "space" });
  useFileMapStore.setState({ open: false });
});

describe("tasks page store", () => {
  test("opens, closes and toggles", () => {
    state().toggleTasks();
    expect(state().open).toBe(true);
    state().toggleTasks();
    expect(state().open).toBe(false);
    state().openTasks();
    state().closeTasks();
    expect(state().open).toBe(false);
  });

  test("only one of the file map and Tasks is open", () => {
    useFileMapStore.getState().openMap();
    state().openTasks();
    expect(useFileMapStore.getState().open).toBe(false);
    useFileMapStore.getState().toggleMap();
    expect(state().open).toBe(false);
    expect(useFileMapStore.getState().open).toBe(true);
  });

  test("selecting a page closes it", () => {
    state().openTasks();
    useTreeStore.getState().select(5);
    expect(state().open).toBe(false);
  });

  test("remembers the scope", () => {
    state().setScope("all");
    state().openTasks();
    expect(state().scope).toBe("all");
  });
});
