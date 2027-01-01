import { invoke } from "@tauri-apps/api/core";
import type { TreeNode } from "../../lib/types";

// Rust lets only the hidden PDF window call these.
export const pdfApi = {
  page: () => invoke<TreeNode>("pdf_page"),
  drawn: (problem?: string) => invoke<void>("pdf_drawn", { problem: problem ?? null }),
};

export function isPdfWindow(search: string): boolean {
  return new URLSearchParams(search).get("pdf") === "1";
}
