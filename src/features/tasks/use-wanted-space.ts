import { useSpacesStore } from "../../stores/spaces-store";
import { useTasksPageStore } from "../../stores/tasks-page-store";

export function useWantedSpace(): number | null | undefined {
  const scope = useTasksPageStore((state) => state.scope);
  const activeSpaceId = useSpacesStore((state) => state.activeSpaceId);
  if (scope === "all") return null;
  return activeSpaceId ?? undefined;
}
