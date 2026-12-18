import { decodeHostname } from "./punycode-decode";

export interface LinkCardInfo {
  href: string;
  title: string;
  domain: string;
}

const WEB_PROTOCOLS = ["http:", "https:"];

function parseWebUrl(href: string): URL | null {
  try {
    const url = new URL(href);
    return WEB_PROTOCOLS.includes(url.protocol) && url.hostname ? url : null;
  } catch {
    return null;
  }
}

function readablePath(url: URL): string {
  const path = `${url.pathname}${url.search}${url.hash}`;
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function withoutTrailingSlash(text: string): string {
  return text.replace(/\/+$/, "");
}

function titleFor(url: URL, href: string, text: string, domain: string): string {
  const trimmed = text.trim();
  const isBareUrl = !trimmed || withoutTrailingSlash(trimmed) === withoutTrailingSlash(href.trim());
  if (!isBareUrl) return trimmed;
  const path = readablePath(url);
  return path === "/" ? domain : path;
}

export function linkCardInfo(href: string, text: string): LinkCardInfo | null {
  const url = parseWebUrl(href);
  if (!url) return null;
  const domain = decodeHostname(url.hostname).replace(/^www\./i, "");
  return { href: url.href, title: titleFor(url, href, text, domain), domain };
}
