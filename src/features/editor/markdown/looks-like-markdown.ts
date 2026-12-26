const BLOCK_PATTERNS = [
  /^#{1,6}\s/m,
  /^[^\S\n]*[-*+]\s+\S/m,
  /^[^\S\n]*\d+[.)]\s+\S/m,
  /^[^\S\n]*>\s/m,
  /^[^\S\n]*\[[ xX]\]\s+\S/m,
  /^```/m,
  /^[^\S\n]*<details/im,
  /^[^\S\n]*\|.*\|\s*$/m,
  /^(-{3,}|\*{3,}|_{3,})\s*$/m,
];

const INLINE_PATTERNS = [
  /\*\*[^*\s][^*]*\*\*/,
  /__[^_\s][^_]*__/,
  /~~[^~\s][^~]*~~/,
  /==[^=\s][^=]*==/,
  /`[^`\s][^`]*`/,
  /\[[^\]]+\]\([^)]+\)/,
];

export function looksLikeMarkdown(text: string): boolean {
  if (!text.trim()) return false;
  return [...BLOCK_PATTERNS, ...INLINE_PATTERNS].some((pattern) => pattern.test(text));
}
