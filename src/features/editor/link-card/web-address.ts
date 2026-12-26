import { linkCardInfo } from "./link-card-info";

const STARTS_WITH_WWW = /^www\.[^\s.]/i;

export function webAddress(href: string): string | null {
  const link = href.trim();
  const address = STARTS_WITH_WWW.test(link) ? `https://${link}` : link;
  return linkCardInfo(address, "")?.href ?? null;
}
