export interface Space {
  id: number;
  name: string;
  icon: string;
  position: number;
  theme: string;
}

export interface SpaceThemeInput {
  mode: "auto" | "light" | "dark";
  colors: string[];
  grain: number;
  angle: number;
}

export type NodeKind = "folder" | "page" | "file";

export interface TreeNode {
  id: number;
  space_id: number;
  parent_id: number | null;
  kind: NodeKind;
  title: string;
  icon: string;
  position: number;
  attachment_id: string | null;
  updated_at: number;
  favorite_at: number | null;
  trashed_at: number | null;
  locked: boolean;
  layout: string;
}

export interface DailyNote {
  node: TreeNode;
  created: boolean;
}

export interface TextMatch {
  node_id: number;
  title: string;
  space_id: number;
  snippet: string;
  rank: number;
}

export interface Page {
  id: number;
  title: string;
  content: string;
}

export type AttachmentKind = "image" | "pdf" | "sheet" | "doc" | "other";

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: AttachmentKind;
  path: string;
}

export interface PageVersion {
  id: number;
  page_id: number;
  title: string;
  source: "you" | "agent";
  created_at: number;
}

export interface PageVersionBody {
  id: number;
  page_id: number;
  title: string;
  content: string;
}

export interface AgentChange {
  id: number;
  node_id: number;
  tool: string;
  before: string;
  after: string;
  created_at: number;
}

export interface MapNode {
  id: number;
  space_id: number;
  parent_id: number | null;
  kind: NodeKind;
  title: string;
  icon: string;
  attachment_id: string | null;
}

export type MapEdgeKind = "link" | "folder";

export interface MapEdge {
  source: number;
  target: number;
  kind: MapEdgeKind;
}

export interface FileMap {
  nodes: MapNode[];
  edges: MapEdge[];
}

export interface Backlink {
  node: TreeNode;
  snippet: string;
}

export interface Backlinks {
  items: Backlink[];
  more: boolean;
}

export type PageStatus = "" | "todo" | "doing" | "done";

export interface PageProperties {
  tags: string[];
  status: PageStatus;
  date: string | null;
  url: string | null;
}

export type PropertiesChange = Partial<PageProperties>;

export interface TagCount {
  tag: string;
  count: number;
}
