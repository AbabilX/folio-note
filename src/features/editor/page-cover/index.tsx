import { useMemo } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { parseLayout } from "../../page-menu/model/page-layout";
import { CoverFrame } from "./cover-frame";
import { pickAndUploadCover, saveCover } from "./save-cover";

export function PageCover({ pageId, locked }: { pageId: number; locked: boolean }) {
  const layout = useTreeStore((state) => state.nodes.find((node) => node.id === pageId)?.layout ?? "");
  const cover = useMemo(() => parseLayout(layout).cover, [layout]);
  if (!cover) return null;
  return (
    <CoverFrame
      cover={cover}
      locked={locked}
      onSave={(next) => void saveCover(pageId, next)}
      onUpload={() => void pickAndUploadCover(pageId)}
    />
  );
}
