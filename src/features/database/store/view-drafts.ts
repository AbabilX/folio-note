import type { DatabaseSnapshot } from "../../../lib/types";
import type { OptimisticSession } from "./optimistic-session";
import { changeList, type SnapshotPatch } from "./snapshot-patches";
import type { StoreDeps } from "./store-deps";

const patchConfig = (viewId: number, config: string): SnapshotPatch =>
  changeList("views", (views) => views.map((view) => (view.id === viewId ? { ...view, config } : view)));

export function createViewDrafts(session: OptimisticSession<DatabaseSnapshot>, deps: StoreDeps) {
  const waiting = new Map<number, { config: string; timer: ReturnType<typeof setTimeout> }>();

  function cancel(viewId: number) {
    clearTimeout(waiting.get(viewId)?.timer);
    waiting.delete(viewId);
    session.hold(`view:${viewId}`, null);
  }

  function flush(viewId: number) {
    const draft = waiting.get(viewId);
    if (!draft) return;
    const { config } = draft;
    const name = () => session.shown()?.views.find((view) => view.id === viewId)?.name ?? "";
    void session.run({ patch: patchConfig(viewId, config), write: () => deps.databases.updateView(viewId, name(), config) });
    cancel(viewId);
  }

  function save(viewId: number, config: string) {
    cancel(viewId);
    waiting.set(viewId, { config, timer: setTimeout(() => flush(viewId), deps.saveDelay) });
    session.hold(`view:${viewId}`, patchConfig(viewId, config));
  }

  return { save, flush, cancel, flushAll: () => [...waiting.keys()].forEach(flush) };
}
