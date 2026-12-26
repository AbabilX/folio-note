const BARE_TASK_LINE = /^([^\S\n]*)\[([ xX])\]\s+/gm;

export function pastedMarkdown(text: string): string {
  return text.replace(BARE_TASK_LINE, "$1- [$2] ");
}
