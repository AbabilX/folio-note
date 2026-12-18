export interface SnippetPart {
  text: string;
  matched: boolean;
}

const MATCH_START = "\u0001";
const MATCH_END = "\u0002";

export function snippetParts(snippet: string): SnippetPart[] {
  const parts: SnippetPart[] = [];
  let matched = false;
  let text = "";
  const finishPart = () => {
    if (text) parts.push({ text, matched });
    text = "";
  };
  for (const letter of snippet.replace(/\s+/g, " ")) {
    if (letter === MATCH_START || letter === MATCH_END) {
      finishPart();
      matched = letter === MATCH_START;
    } else {
      text += letter;
    }
  }
  finishPart();
  return parts;
}
