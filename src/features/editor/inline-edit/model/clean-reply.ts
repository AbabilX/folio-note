interface CleanOptions {
  selectionIsFenced?: boolean;
}

const OPEN_TAG = "<replacement>";
const CLOSE_TAG = "</replacement>";
const WHOLE_FENCE = /^```[\w-]*\n([\s\S]*?)\n```$/;

function insideTags(reply: string): string {
  const start = reply.lastIndexOf(OPEN_TAG);
  if (start === -1) return reply;
  const body = reply.slice(start + OPEN_TAG.length);
  const end = body.indexOf(CLOSE_TAG);
  return end === -1 ? body : body.slice(0, end);
}

function withoutWholeFence(text: string): string {
  const match = text.match(WHOLE_FENCE);
  if (!match || match[1].includes("\n```")) return text;
  return match[1].trim();
}

export function cleanReply(reply: string, options: CleanOptions = {}): string {
  const text = insideTags(reply).trim();
  return options.selectionIsFenced ? text : withoutWholeFence(text);
}
