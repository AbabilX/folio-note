import { notes } from "../../../lib/api-notes";
import type { PageStatus } from "../../../lib/types";
import { useLiveSyncStore } from "../../live-sync/live-sync-store";
import { createPreviewCache } from "./preview-cache";
import { previewExcerpt } from "./preview-excerpt";

export interface PreviewData {
  title: string;
  status: PageStatus;
  tags: string[];
  excerpt: string;
}

async function read(pageId: number): Promise<PreviewData> {
  const [page, properties] = await Promise.all([notes.getPage(pageId), notes.getPageProperties(pageId)]);
  return { title: page.title, status: properties.status, tags: properties.tags, excerpt: previewExcerpt(page.content) };
}

export const readPreview = createPreviewCache(read, () => useLiveSyncStore.getState().tick);
