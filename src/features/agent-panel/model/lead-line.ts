const MAX_LEAD = 48;
const LEAD = /^([^\s#>*\-`|[][^\n]*?)(?:\.\.\.|…)\n\s*\n([\s\S]+)$/;

export function splitLeadLine(text: string): { lead: string; body: string } {
  const match = LEAD.exec(text);
  if (!match || match[1].length > MAX_LEAD) return { lead: "", body: text };
  return { lead: `${match[1].trim()}…`, body: match[2].trim() };
}
