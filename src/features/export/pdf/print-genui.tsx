import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import { GenUI } from "../../genui";
import { parseWidget } from "../../genui/parse-widget";

export function drawWidgets(root: HTMLElement) {
  for (const code of root.querySelectorAll("pre > code.language-genui")) {
    const widget = parseWidget(code.textContent ?? "");
    if (!widget) continue;
    const container = document.createElement("div");
    const view = createRoot(container);
    try {
      flushSync(() => view.render(<GenUI widget={widget} print />));
      const panel = container.firstElementChild;
      if (panel) code.parentElement?.replaceWith(panel.cloneNode(true));
    } finally {
      view.unmount();
    }
  }
}
