import { create } from "zustand";
import { persist } from "zustand/middleware";

export const PROJECT_COLORS = ["violet", "emerald", "sky", "amber", "rose"] as const;
export type ProjectColor = (typeof PROJECT_COLORS)[number];

export interface ProjectEntry {
  color: ProjectColor;
  addedAt: number;
}

interface ProjectsState {
  entries: Record<number, ProjectEntry>;
  collapsed: boolean;
  isProject: (nodeId: number) => boolean;
  addProject: (nodeId: number, color?: ProjectColor) => void;
  removeProject: (nodeId: number) => void;
  toggleProject: (nodeId: number) => void;
  setColor: (nodeId: number, color: ProjectColor) => void;
  toggleCollapsed: () => void;
}

function isProjectColor(value: unknown): value is ProjectColor {
  return typeof value === "string" && (PROJECT_COLORS as readonly string[]).includes(value);
}

function pickNextColor(entries: Record<number, ProjectEntry>): ProjectColor {
  const count = Object.keys(entries).length;
  return PROJECT_COLORS[count % PROJECT_COLORS.length] ?? "violet";
}

function sanitizeEntries(raw: unknown): Record<number, ProjectEntry> {
  if (!raw || typeof raw !== "object") return {};
  const clean: Record<number, ProjectEntry> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const id = Number(key);
    if (!Number.isInteger(id) || id <= 0 || !value || typeof value !== "object") continue;
    const record = value as Partial<ProjectEntry>;
    clean[id] = {
      color: isProjectColor(record.color) ? record.color : "violet",
      addedAt: typeof record.addedAt === "number" && Number.isFinite(record.addedAt) ? record.addedAt : 0,
    };
  }
  return clean;
}

export const useProjectsStore = create<ProjectsState>()(
  persist(
    (set, get) => ({
      entries: {},
      collapsed: false,

      isProject: (nodeId) => Boolean(get().entries[nodeId]),

      addProject: (nodeId, color) =>
        set((state) => {
          if (state.entries[nodeId]) return state;
          const chosen = color ?? pickNextColor(state.entries);
          return {
            entries: {
              ...state.entries,
              [nodeId]: { color: chosen, addedAt: Date.now() },
            },
          };
        }),

      removeProject: (nodeId) =>
        set((state) => {
          if (!state.entries[nodeId]) return state;
          const next = { ...state.entries };
          delete next[nodeId];
          return { entries: next };
        }),

      toggleProject: (nodeId) => {
        if (get().entries[nodeId]) get().removeProject(nodeId);
        else get().addProject(nodeId);
      },

      setColor: (nodeId, color) =>
        set((state) => {
          const existing = state.entries[nodeId];
          if (!existing) return state;
          return { entries: { ...state.entries, [nodeId]: { ...existing, color } } };
        }),

      toggleCollapsed: () => set((state) => ({ collapsed: !state.collapsed })),
    }),
    {
      name: "folio-projects",
      merge: (saved, current) => {
        const stored = (saved ?? {}) as Partial<ProjectsState>;
        return {
          ...current,
          entries: sanitizeEntries(stored.entries),
          collapsed: typeof stored.collapsed === "boolean" ? stored.collapsed : false,
        };
      },
    },
  ),
);
