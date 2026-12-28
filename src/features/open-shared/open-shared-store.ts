import { create } from "zustand";
import { fractionOf } from "../../components/liquid-fill";
import { useSpacesStore } from "../../stores/spaces-store";
import { useToastStore } from "../../stores/toast-store";
import { useTreeStore } from "../../stores/tree-store";
import { useSettingsWindow } from "../settings/settings-window/window-store";
import { shareApi } from "../share/model/share-api";
import { useShareStore } from "../share/share-store";
import { cleanPage } from "./model/clean-page";
import { type PageToSave, type SharedPage, openApi } from "./model/open-api";
import { openProblem } from "./model/open-problem";

export type OpenStep = "closed" | "looking" | "asking" | "saving";

interface OpenSharedState {
  step: OpenStep;
  shared: SharedPage | null;
  page: PageToSave | null;
  spaceId: number | null;
  progress: number | undefined;
  problem: string | null;
  look: (link: string) => Promise<void>;
  chooseSpace: (id: number) => void;
  save: () => Promise<void>;
  close: () => void;
}

const CLOSED = { step: "closed", shared: null, page: null, spaceId: null, progress: undefined, problem: null } as const;

async function showSavedPage(spaceId: number, pageId: number) {
  useSettingsWindow.getState().close();
  useShareStore.getState().close();
  useSpacesStore.getState().switchTo(spaceId);
  await useTreeStore.getState().load(spaceId);
  useTreeStore.getState().select(pageId);
}

export const useOpenSharedStore = create<OpenSharedState>((set, get) => {
  // Goes up when the dialog opens or closes. An answer for an older one is dropped.
  let visit = 0;

  return {
    ...CLOSED,

    look: async (link) => {
      if (get().step === "looking" || get().step === "saving") return;
      const asked = ++visit;
      set({ ...CLOSED, step: "looking", spaceId: useSpacesStore.getState().activeSpaceId });
      try {
        const shared = await openApi.look(link.trim());
        if (asked !== visit) return;
        const page = cleanPage(shared.page);
        if (!page) throw "damaged";
        set({ shared, page });
      } catch (problem) {
        if (asked === visit) set({ problem: openProblem(problem) });
      } finally {
        if (asked === visit) set({ step: "asking" });
      }
    },

    chooseSpace: (spaceId) => set({ spaceId }),

    save: async () => {
      const { step, page, spaceId } = get();
      if (step !== "asking" || !page || spaceId === null) return;
      const asked = visit;
      set({ step: "saving", problem: null, progress: undefined });
      const stop = await shareApi.onProgress(({ page_id, done, total }) => {
        if (page_id === null) set({ progress: fractionOf(done, total) });
      });
      try {
        const node = await openApi.save(spaceId, page);
        if (asked === visit) set(CLOSED);
        await showSavedPage(spaceId, node.id);
        const space = useSpacesStore.getState().spaces.find((item) => item.id === spaceId);
        useToastStore.getState().show(`Saved in ${space?.name ?? "Folio Note"}`);
      } catch (problem) {
        if (asked === visit) set({ step: "asking", progress: undefined, problem: openProblem(problem) });
      } finally {
        stop();
      }
    },

    close: () => {
      visit += 1;
      set(CLOSED);
      void openApi.close().catch(() => undefined);
    },
  };
});
