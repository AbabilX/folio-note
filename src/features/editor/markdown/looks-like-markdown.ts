const BLOCK_PATTERNS = [
  /^#{1,6}\s/m,
  /^\s*[-*+]\s+\S/m,
  /^\s*\d+[.)]\s+\S/m,
  /^\s*>\s/m,
  /^\s*\[[ xX]\]\s+\S/m,
  /^```/m,
  /^\s*<details/im,
  /^\s*\|.*\|\s*$/m,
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
