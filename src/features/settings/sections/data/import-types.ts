export type ImportKind = "folder" | "zip" | "markdown";

export interface PickedSource {
  name: string;
}

export interface ImportProgress {
  done: number;
  total: number;
}

export interface ImportSummary {
  space_id: number;
  pages: number;
  files: number;
  links_resolved: number;
  links_unresolved: number;
  skipped: number;
}
