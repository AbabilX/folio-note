export interface Space {
  id: number;
  name: string;
  icon: string;
  position: number;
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
}

export interface Page {
  id: number;
  title: string;
  content: string;
}

export type AttachmentKind = "image" | "pdf" | "sheet" | "other";

export interface Attachment {
  id: string;
  name: string;
  mime: string;
  size: number;
  kind: AttachmentKind;
  path: string;
}
