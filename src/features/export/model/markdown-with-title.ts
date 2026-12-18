export function markdownWithTitle(body: string, title: string): string {
  const cleanTitle = title.trim();
  return cleanTitle ? `# ${cleanTitle}\n\n${body}` : body;
}
