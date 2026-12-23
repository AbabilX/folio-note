const MAX_LENGTH = 2000;
const HAS_SCHEME = /^[a-z][a-z0-9+.-]*:(?!\d{1,5}(?:[/?#]|$))/i;
const HAS_WEB_HOST = /^https?:\/\/(?:[^/?#]*@)?[^/?#:@]/i;
const SPACE_OR_HIDDEN =
  /[\s\p{Cc}\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u2028-\u202E\u2060-\u206F\u2800\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFFB\u{1BCA0}-\u{1BCA3}\u{1D173}-\u{1D17A}\u{E0000}-\u{E0FFF}]/u;

function hostOf(link: string): string | null {
  try {
    const url = new URL(link);
    return ["http:", "https:"].includes(url.protocol) ? url.hostname : null;
  } catch {
    return null;
  }
}

export function toWebLink(typed: string): string | null {
  const text = typed.trim();
  const isBare = !HAS_SCHEME.test(text);
  const link = isBare ? `https://${text}` : text;
  if (link.length > MAX_LENGTH || SPACE_OR_HIDDEN.test(link) || !HAS_WEB_HOST.test(link)) return null;
  const host = hostOf(link);
  if (!host || (isBare && !host.includes("."))) return null;
  return link;
}
