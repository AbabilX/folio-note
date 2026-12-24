export function focusOpenPageTitle(): boolean {
  const input = document.querySelector<HTMLTextAreaElement>(".sv-main .page-title-input");
  if (!input) return false;
  input.focus();
  input.select();
  return true;
}
