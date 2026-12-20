export interface QuickAction {
  label: string;
  instruction: string;
}

export interface EditPromptInput {
  instruction: string;
  selection: string;
  before: string;
  after: string;
  pageTitle: string;
}

export const QUICK_ACTIONS: QuickAction[] = [
  { label: "Improve", instruction: "Improve the writing: clearer and smoother, same meaning." },
  { label: "Shorter", instruction: "Make it shorter. Keep every important point." },
  { label: "Fix grammar", instruction: "Fix spelling, grammar and punctuation. Change nothing else." },
  { label: "Make detailed", instruction: "Make it more detailed, with concrete points." },
  { label: "Turn into table", instruction: "Turn it into a markdown table." },
  { label: "Translate", instruction: "Translate it: Bangla to English, or English to Bangla." },
];

const CONTEXT_CHARS = 1500;
const TAG_NAMES = ["selection", "before", "after", "replacement"];

function graphemeStarts(text: string): number[] {
  const segmenter = new Intl.Segmenter(undefined, { granularity: "grapheme" });
  return Array.from(segmenter.segment(text), (part) => part.index);
}

function keepEnd(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const start = graphemeStarts(text).find((index) => index >= text.length - limit) ?? text.length;
  return text.slice(start);
}

function keepStart(text: string, limit: number): string {
  if (text.length <= limit) return text;
  const starts = graphemeStarts(text).filter((index) => index <= limit);
  return text.slice(0, starts[starts.length - 1] ?? 0);
}

function neutralizeTags(text: string): string {
  return TAG_NAMES.reduce((result, name) => result.split(`</${name}>`).join(`</ ${name}>`).split(`<${name}>`).join(`< ${name}>`), text);
}

function section(name: string, text: string): string {
  return text.trim() ? `<${name}>\n${neutralizeTags(text)}\n</${name}>` : "";
}

export function buildEditPrompt(input: EditPromptInput): string {
  const instruction = input.instruction.trim() || QUICK_ACTIONS[0].instruction;
  const lines = [
    "You are editing one part of a note in Folio Note. Rewrite only the text inside <selection> as the instruction says.",
    "Rules:",
    "- Reply with the new markdown only, between <replacement> and </replacement>. No explanation before or after.",
    "- Do not use any tools. Do not read, create or edit any page or file.",
    "- Keep the language of the selection (Bangla stays Bangla) unless the instruction asks for a translation.",
    "- Keep links, bold, lists and other markdown unless the instruction changes them.",
    "- Keep any <u>, <mark data-color=...> and <span data-color=...> tags, closed in the right order, around the words they cover.",
    "- The text around the selection is context only. Do not repeat it.",
    input.pageTitle.trim() ? `Page title: ${input.pageTitle.trim()}` : "",
    section("before", keepEnd(input.before, CONTEXT_CHARS)),
    section("selection", input.selection),
    section("after", keepStart(input.after, CONTEXT_CHARS)),
    `Instruction: ${instruction}`,
  ];
  return lines.filter(Boolean).join("\n\n");
}
