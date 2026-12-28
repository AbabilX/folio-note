/** The old way works inside a sandboxed frame, where the clipboard API is often refused. */
function copyThroughField(text: string): boolean {
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.className = "fv-copy-field";
  const focused = document.activeElement;
  document.body.append(field);
  field.select();
  const copied = document.execCommand("copy");
  field.remove();
  if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  return copied;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (copyThroughField(text)) return true;
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
