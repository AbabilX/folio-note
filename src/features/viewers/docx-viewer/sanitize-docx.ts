const RASTER_DATA_URL = /^data:image\/(?:png|jpeg|jpg|gif|webp|bmp);base64,[A-Za-z0-9+/=\s]+$/i;
const CSS_COMMENT_RE = /\/\*[\s\S]*?\*\//g;
const CSS_AT_IMPORT_RE = /@import\b[^;{}]*(?:;|$)/gi;
const CSS_DANGEROUS_FUNC_RE = /\b(?:expression|-moz-binding|behavior)\s*(?:\(|:)/gi;
const CSS_URL_RE = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)\s'"]*))\s*\)/gi;

const ALLOWED_TAGS = new Set([
  // HTML document & layout elements produced by docx-preview
  "div", "section", "article", "header", "footer", "main", "aside", "nav",
  "p", "span", "br", "hr", "wbr",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "strong", "b", "em", "i", "u", "s", "del", "ins", "sub", "sup", "mark", "small",
  "code", "pre", "blockquote", "q", "cite", "abbr",
  "ul", "ol", "li", "dl", "dt", "dd",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td", "caption", "colgroup", "col",
  "figure", "figcaption", "a", "img",
  // Safe SVG shapes for Word borders, rules, and VML drawings
  "svg", "g", "rect", "circle", "ellipse", "line", "polyline", "polygon", "path",
  "text", "tspan", "image", "defs", "clippath", "lineargradient", "radialgradient", "stop",
  // Safe MathML elements for Word equations
  "math", "mrow", "mi", "mo", "mn", "mtext", "mspace", "msup", "msub", "msubsup",
  "mfrac", "msqrt", "mroot", "mover", "munder", "munderover", "mtable", "mtr", "mtd",
  "mfenced", "mstyle", "mpadded",
]);

const ALLOWED_ATTRS = new Set([
  "id", "class", "style", "title", "dir", "lang", "name",
  "colspan", "rowspan", "headers", "scope", "start", "reversed", "value",
  "alt", "width", "height", "href", "xlink:href", "src",
  "viewbox", "xmlns", "preserveaspectratio",
  "x", "y", "x1", "y1", "x2", "y2", "cx", "cy", "r", "rx", "ry", "d", "points",
  "fill", "fill-opacity", "fill-rule", "stroke", "stroke-width", "stroke-opacity",
  "stroke-dasharray", "stroke-linecap", "stroke-linejoin", "opacity", "transform",
  "clip-path", "offset", "stop-color", "stop-opacity", "gradientunits", "gradienttransform",
  "text-anchor", "font-family", "font-size", "font-weight", "dx", "dy",
  "display", "stretchy", "lspace", "rspace", "columnalign", "rowalign",
]);

export function isSafeRasterDataUrl(value: string): boolean {
  return RASTER_DATA_URL.test(value.trim());
}

export function isSafeLinkHref(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith("#")) return trimmed.length > 1;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

/** Strips @import, legacy script CSS, and any external or non-raster CSS url(...). */
export function sanitizeCssText(css: string): string {
  const stripped = css
    .replace(CSS_COMMENT_RE, "")
    .replace(CSS_AT_IMPORT_RE, "")
    .replace(CSS_DANGEROUS_FUNC_RE, "blocked(");

  return stripped.replace(CSS_URL_RE, (_match, dbl: string | undefined, sgl: string | undefined, bare: string | undefined) => {
    const raw = (dbl ?? sgl ?? bare ?? "").trim();
    if (isSafeRasterDataUrl(raw)) return `url("${raw}")`;
    return "none";
  });
}

function sanitizeAttributes(element: Element, tagName: string): boolean {
  for (const attr of Array.from(element.attributes)) {
    const lowerName = attr.name.toLowerCase();
    if (lowerName.startsWith("on") || !ALLOWED_ATTRS.has(lowerName)) {
      element.removeAttribute(attr.name);
      continue;
    }

    if (lowerName === "style") {
      const clean = sanitizeCssText(attr.value).trim();
      if (clean) element.setAttribute(attr.name, clean);
      else element.removeAttribute(attr.name);
      continue;
    }

    if (lowerName === "src") {
      if (tagName === "img" && isSafeRasterDataUrl(attr.value)) continue;
      if (tagName === "img") return false;
      element.removeAttribute(attr.name);
      continue;
    }

    if (lowerName === "href" || lowerName === "xlink:href") {
      if (tagName === "a" && isSafeLinkHref(attr.value)) continue;
      if (tagName === "image" && isSafeRasterDataUrl(attr.value)) continue;
      element.removeAttribute(attr.name);
    }
  }
  return true;
}

function sanitizeElementTree(element: Element): boolean {
  const tagName = element.tagName.toLowerCase();
  if (!ALLOWED_TAGS.has(tagName)) return false;
  if (!sanitizeAttributes(element, tagName)) return false;

  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType === 3) continue; // Text node
    if (child.nodeType === 1) {
      if (!sanitizeElementTree(child as Element)) child.parentNode?.removeChild(child);
      continue;
    }
    child.parentNode?.removeChild(child);
  }
  return true;
}

export interface SanitizedDocx {
  styles: HTMLStyleElement[];
  bodyNodes: Node[];
}

/** Sanitizes detached docx-preview output in place without serializing back through innerHTML. */
export function sanitizeDocxNodes(nodes: Node[]): SanitizedDocx {
  const styles: HTMLStyleElement[] = [];
  const bodyNodes: Node[] = [];

  for (const node of nodes) {
    if (node.nodeType === 3) {
      bodyNodes.push(node);
      continue;
    }
    if (node.nodeType !== 1) continue;

    const element = node as Element;
    const tagName = element.tagName.toLowerCase();
    if (tagName === "style") {
      for (const attr of Array.from(element.attributes)) element.removeAttribute(attr.name);
      element.textContent = sanitizeCssText(element.textContent ?? "");
      styles.push(element as HTMLStyleElement);
      continue;
    }

    if (sanitizeElementTree(element)) bodyNodes.push(element);
  }

  return { styles, bodyNodes };
}
