export function createDateChip(label: string, date: string, overdue: boolean): HTMLElement {
  const chip = document.createElement("span");
  chip.className = overdue ? "date-chip date-chip-overdue" : "date-chip";
  chip.contentEditable = "false";
  chip.dataset.date = date;
  chip.title = `${overdue ? "Overdue, " : ""}${date}. Click or press Alt+Down to change.`;
  chip.textContent = label;
  return chip;
}
