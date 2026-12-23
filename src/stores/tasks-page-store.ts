import { create } from "zustand";
import { useFileMapStore } from "./file-map-store";

export type TaskScope = "space" | "all";

interface TasksPageState {
  open: boolean;
  scope: TaskScope;
  openTasks: () => void;
  closeTasks: () => void;
  toggleTasks: () => void;
  setScope: (scope: TaskScope) => void;
}

export const useTasksPageStore = create<TasksPageState>((set, get) => ({
  open: false,
  scope: "space",
  openTasks: () => {
    useFileMapStore.getState().closeMap();
    set({ open: true });
  },
  closeTasks: () => set({ open: false }),
  toggleTasks: () => (get().open ? get().closeTasks() : get().openTasks()),
  setScope: (scope) => set({ scope }),
}));

useFileMapStore.subscribe((map) => {
  if (map.open && useTasksPageStore.getState().open) useTasksPageStore.getState().closeTasks();
});
