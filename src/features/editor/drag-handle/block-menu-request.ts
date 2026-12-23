export const BLOCK_MENU_EVENT = "folio-block-menu";

export interface BlockMenuRequest {
  rect: DOMRect;
}

export function requestBlockMenu(editorElement: HTMLElement, beside: Element | null) {
  if (!beside) return;
  const detail: BlockMenuRequest = { rect: beside.getBoundingClientRect() };
  editorElement.dispatchEvent(new CustomEvent(BLOCK_MENU_EVENT, { detail }));
}
