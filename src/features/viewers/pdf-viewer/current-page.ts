export interface PageBottom {
  number: number;
  bottom: number;
}

export function currentPage(pages: PageBottom[], readingLine: number): number {
  const reached = pages.find((page) => page.bottom > readingLine);
  return reached?.number ?? pages[pages.length - 1]?.number ?? 1;
}
