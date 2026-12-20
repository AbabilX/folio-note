const BARE_TASK_LINE = /^(\s*)\[([ xX])\]\s+/gm;

export function pastedMarkdown(text: string): string {
  return text.replace(BARE_TASK_LINE, "$1- [$2] ");
}
