export type ExportExtension = "md" | "docx" | "pdf";

const MAX_NAME_LENGTH = 120;

export function exportFileName(title: string, extension: ExportExtension): string {
  const cleaned = title
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[\s.-]+|[\s.-]+$/g, "")
    .slice(0, MAX_NAME_LENGTH)
    .trim();
  return `${cleaned || "Untitled"}.${extension}`;
}
