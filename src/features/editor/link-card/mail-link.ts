const MAIL_LINK = /^mailto:[^\s@?]+@[^\s@?]+(?:\?\S*)?$/i;

export function mailLink(href: string): string | null {
  const link = href.trim();
  return MAIL_LINK.test(link) ? link : null;
}
