import { useEffect, useRef, useState } from "react";
import { openExternalLink } from "../../editor/link-card/open-external-link";
import { ensurePageMargins } from "./page-margin";
import { DOCX_CLASS_NAME, type RenderedDocx } from "./render-docx";

interface DocxStageProps {
  rendered: RenderedDocx;
  scale: number | null;
  onMeasureWidth: (width: number) => void;
}

interface Dimensions {
  width: number;
  height: number;
}

const SHADOW_OVERRIDE_CSS = `
:host {
  display: block;
  color-scheme: light;
}
.${DOCX_CLASS_NAME}-wrapper {
  background: transparent;
  padding: 0;
  gap: 16px;
  width: fit-content;
}
.${DOCX_CLASS_NAME}-wrapper > section.${DOCX_CLASS_NAME} {
  width: 595.3pt;
  background: #fff;
  color: #111;
  box-shadow: 0 2px 10px rgba(16, 24, 40, 0.16);
  border-radius: 2px;
  margin-bottom: 0;
  font-family: "Noto Sans Bengali", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
.${DOCX_CLASS_NAME}-wrapper > section.${DOCX_CLASS_NAME} a[href] {
  cursor: pointer;
}
:where(.${DOCX_CLASS_NAME} table td, .${DOCX_CLASS_NAME} table th) {
  border: 1px solid #c4c9d4;
  padding: 3pt 5pt;
}
`;

function scrollToBookmark(shadow: ShadowRoot, hash: string): void {
  const raw = hash.slice(1);
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    id = raw;
  }
  if (!id) return;
  const escaped = CSS.escape(id);
  const target = shadow.querySelector(`#${escaped}, [name="${escaped}"]`);
  target?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function handleShadowClick(shadow: ShadowRoot, event: Event): void {
  const anchor = (event.target as Element | null)?.closest?.("a[href]");
  if (!anchor) return;
  event.preventDefault();
  const href = anchor.getAttribute("href") ?? "";
  if (href.startsWith("#")) {
    scrollToBookmark(shadow, href);
    return;
  }
  openExternalLink(href);
}

/** Isolates sanitized Word DOM and styles inside a ShadowRoot with scaled layout sizing. */
export function DocxStage({ rendered, scale, onMeasureWidth }: DocxStageProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const shadowRef = useRef<ShadowRoot | null>(null);
  const onMeasureWidthRef = useRef(onMeasureWidth);
  onMeasureWidthRef.current = onMeasureWidth;

  const [naturalSize, setNaturalSize] = useState<Dimensions>({ width: 0, height: 0 });

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const shadow = shadowRef.current ?? host.attachShadow({ mode: "open" });
    shadowRef.current = shadow;

    const overrideStyle = document.createElement("style");
    overrideStyle.textContent = SHADOW_OVERRIDE_CSS;
    shadow.replaceChildren(...rendered.styles, overrideStyle, ...rendered.bodyNodes);

    ensurePageMargins(shadow, DOCX_CLASS_NAME);

    const wrapper = shadow.querySelector<HTMLElement>(`.${DOCX_CLASS_NAME}-wrapper`);
    const measure = () => {
      const width = wrapper ? Math.ceil(wrapper.offsetWidth) : Math.ceil(host.scrollWidth);
      const height = wrapper ? Math.ceil(wrapper.offsetHeight) : Math.ceil(host.scrollHeight);
      if (width <= 0 || height <= 0) return;
      setNaturalSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
      onMeasureWidthRef.current(width);
    };

    const onClick = (event: Event) => handleShadowClick(shadow, event);
    shadow.addEventListener("click", onClick);

    const observer = new ResizeObserver(measure);
    if (wrapper) observer.observe(wrapper);
    measure();

    return () => {
      observer.disconnect();
      shadow.removeEventListener("click", onClick);
      shadow.replaceChildren();
    };
  }, [rendered]);

  const appliedScale = scale ?? 1;
  const ready = scale !== null && naturalSize.width > 0 && naturalSize.height > 0;

  return (
    <div
      className="vw-docx-sizer"
      style={
        ready
          ? { width: Math.ceil(naturalSize.width * appliedScale), height: Math.ceil(naturalSize.height * appliedScale) }
          : undefined
      }
    >
      <div
        ref={hostRef}
        className={`vw-docx-host${ready ? " vw-docx-host-ready" : ""}`}
        style={
          ready
            ? { width: naturalSize.width, transform: `scale(${appliedScale})`, transformOrigin: "top left" }
            : { visibility: "hidden" }
        }
      />
    </div>
  );
}
