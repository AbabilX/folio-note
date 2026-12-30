/** The same rules as `code_from_text` in crates/folio-share/src/code.rs. Rust checks again. */
const LINK_SITE = "https://docs.ababilx.com";
const DEEP_LINK = "folionote://share/";
/** Ten letters and digits without the ones that look alike (i, l, o, 0, 1). */
const CODE = /^[a-hjkmnp-z2-9]{10}$/;

/**
 * The address of the shared note, when the text is a link to one and nothing
 * else. Text with a space or a line break inside is not a link.
 */
export function sharedLinkIn(text: string): string | null {
  const link = text.trim();
  if (/\s/.test(link)) return null;
  const code = link.startsWith(DEEP_LINK) ? link.slice(DEEP_LINK.length) : codeOfWebLink(link);
  return code !== null && CODE.test(code) ? `${LINK_SITE}/${code}` : null;
}

function codeOfWebLink(link: string): string | null {
  try {
    const url = new URL(link.includes("://") ? link : `https://${link}`);
    const ours = url.origin === LINK_SITE && !url.username && !url.password;
    return ours ? url.pathname.replace(/^\/+|\/+$/g, "") : null;
  } catch {
    return null;
  }
}
