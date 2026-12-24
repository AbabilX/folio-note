import { parsePageContent } from "../../../editor/content/parse-page-content";
import { changeSummary } from "./change-summary";
import { tooLargeToCompare } from "./diff-size";
import { countChanges, versionDiff, type ChangeMark } from "./version-diff";

export interface VersionChanges {
  content: string;
  marks: ChangeMark[];
  summary: string;
}

export function versionChanges(versionContent: string, currentContent: string): VersionChanges {
  const before = parsePageContent(versionContent);
  const after = parsePageContent(currentContent);
  if (tooLargeToCompare(before, after)) {
    return { content: versionContent, marks: [], summary: "This page is too large to show changes." };
  }
  const { doc, marks } = versionDiff(before, after);
  return { content: JSON.stringify(doc), marks, summary: `Since this version: ${changeSummary(countChanges(marks))}` };
}
