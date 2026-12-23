import { invoke } from "@tauri-apps/api/core";
import type { TreeNode } from "../../lib/types";

export interface PreviewContent {
  title: string;
  content: string;
  default_space_id: number | null;
}

// Each command acts only on the window that calls it (Rust reads the window label).
export const previewApi = {
  get: () => invoke<PreviewContent>("get_preview"),
  save: (spaceId: number) => invoke<TreeNode>("save_preview", { spaceId }),
  close: () => invoke<void>("close_preview"),
  reportActiveSpace: (spaceId: number | null) => invoke<void>("set_active_space", { spaceId }),
};
