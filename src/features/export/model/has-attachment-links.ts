export function hasAttachmentLinks(markdown: string): boolean {
  return markdown.includes("](attachment:");
}
