import { useTreeStore } from "../../../stores/tree-store";
import { parseLayout } from "../../page-menu/model/page-layout";

export function useHasCover(pageId: number) {
  return useTreeStore((state) => parseLayout(state.nodes.find((node) => node.id === pageId)?.layout ?? "").cover !== undefined);
}
