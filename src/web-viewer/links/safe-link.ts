const ALLOWED_PROTOCOLS = ["http:", "https:", "mailto:", "tel:"];
const STARTS_WITH_WWW = /^www\.[^\s.]/i;

/** The link to follow, or null when it must stay plain text. */
export function safeLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const link = value.trim();
  const address = STARTS_WITH_WWW.test(link) ? `https://${link}` : link;
  try {
    return ALLOWED_PROTOCOLS.includes(new URL(address).protocol) ? address : null;
  } catch {
    return null;
  }
}
