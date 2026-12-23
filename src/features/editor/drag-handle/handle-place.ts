import { handleLayout, roomBeside } from "./handle-room";

const TEXT_OF_BLOCK = ":scope > p, :scope > div > p, :scope > .toggle-content > .toggle-summary";
const LINE_HEIGHT = 27;

function markerWidth(element: HTMLElement): number {
  const list = element.tagName === "LI" ? element.parentElement : null;
  if (!list || list.dataset.type === "taskList") return 0;
  return element.getBoundingClientRect().left - list.getBoundingClientRect().left;
}

function firstLineCenter(element: HTMLElement): number {
  const line = element.querySelector<HTMLElement>(TEXT_OF_BLOCK) ?? element;
  const box = line.getBoundingClientRect();
  const style = getComputedStyle(line);
  const lineHeight = parseFloat(style.lineHeight) || LINE_HEIGHT;
  return box.top + (parseFloat(style.paddingTop) || 0) + Math.min(box.height, lineHeight) / 2;
}

export function placeHandle(root: HTMLElement, host: HTMLElement, page: HTMLElement, element: HTMLElement) {
  const hostBox = host.getBoundingClientRect();
  const blockLeft = element.getBoundingClientRect().left;
  const marker = markerWidth(element);
  const columnBefore = element.closest(".column-cell")?.previousElementSibling?.getBoundingClientRect() ?? null;
  const layout = handleLayout(roomBeside({ blockLeft, page: page.getBoundingClientRect(), columnBefore, marker }));
  root.classList.toggle("is-compact", layout.compact);
  root.classList.toggle("has-plus", layout.showPlus);
  root.style.width = `${layout.width + marker}px`;
  root.style.left = `${blockLeft - marker - layout.width - hostBox.left}px`;
  root.style.top = `${firstLineCenter(element) - hostBox.top}px`;
}
