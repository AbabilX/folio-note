import { pageIdFromMentionHref } from "../page-mention/mention-href";

const SCHEME = /^([a-z][a-z0-9+.-]*):/i;
const WEB_START = /^https?:\/\/[^/?#]/i;
const BARE_ADDRESS = /^[^\s/@]+\.[^\s/@.]+(?:[/?#]\S*)?$/;
const BARE_EMAIL = /^[^\s/@]+@[^\s/@]+\.[^\s/@.]+$/;

function hasWebHost(url: string): boolean {
  if (!WEB_START.test(url)) return false;
  try {
    return new URL(url).hostname !== "";
  } catch {
    return false;
  }
}

function checkWithScheme(url: string, scheme: string): string | null {
  if (scheme === "http" || scheme === "https") return hasWebHost(url) ? url : null;
  if (scheme === "mailto") return url.length > "mailto:".length ? url : null;
  if (scheme === "folio") return pageIdFromMentionHref(url) !== null ? url : null;
  return null;
}

export function normalizeLinkUrl(input: string): string | null {
  const url = input.trim();
  if (!url || /\s/.test(url)) return null;
  const scheme = SCHEME.exec(url);
  if (scheme) return checkWithScheme(url, scheme[1].toLowerCase());
  if (BARE_EMAIL.test(url)) return `mailto:${url}`;
  if (BARE_ADDRESS.test(url)) return checkWithScheme(`https://${url}`, "https");
  return null;
}
