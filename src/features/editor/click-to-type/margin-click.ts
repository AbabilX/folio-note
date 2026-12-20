interface Box {
  top: number;
  bottom: number;
  left: number;
  right: number;
}

const MARGIN_CLASSES = ["page-editor", "page-column", "page-body"];

export function isMarginElement(classNames: Iterable<string>): boolean {
  return [...classNames].some((name) => MARGIN_CLASSES.includes(name));
}

export function marginClickKind(clientY: number, editor: Box): "below" | "beside" | "none" {
  if (clientY > editor.bottom) return "below";
  if (clientY >= editor.top) return "beside";
  return "none";
}

export function xInsideEditor(clientX: number, editor: Box): number {
  return Math.min(Math.max(clientX, editor.left + 1), editor.right - 1);
}
