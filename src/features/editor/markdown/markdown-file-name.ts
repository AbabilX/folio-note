export function markdownFileName(title: string): string {
  const cleaned = title.replace(/[\\/:*?"<>|]+/g, "-").trim();
  return `${cleaned || "Untitled"}.md`;
}
