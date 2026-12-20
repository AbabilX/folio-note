function isHeaderRow(row: Element): boolean {
  const cells = Array.from(row.children);
  return cells.length > 0 && cells.every((cell) => cell.tagName === "TH");
}

export function liftHeaderRows(root: HTMLElement) {
  root.querySelectorAll("table").forEach((table) => {
    const body = Array.from(table.children).find((child) => child.tagName === "TBODY");
    const firstRow = body?.firstElementChild;
    if (!body || !firstRow || !isHeaderRow(firstRow)) return;
    const head = table.ownerDocument.createElement("thead");
    head.append(firstRow);
    table.insertBefore(head, body);
  });
}
