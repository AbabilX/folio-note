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

export function tableSize(columnCount: number): "" | "print-wide" | "print-widest" {
  if (columnCount <= 5) return "";
  return columnCount <= 9 ? "print-wide" : "print-widest";
}

export function shrinkWideTables(root: HTMLElement) {
  root.querySelectorAll("table").forEach((table) => {
    const size = tableSize(table.rows[0]?.cells.length ?? 0);
    if (size) table.classList.add(size);
  });
}
