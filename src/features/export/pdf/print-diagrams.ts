import { renderMermaid } from "../../editor/mermaid/render-mermaid";

async function drawDiagram(code: HTMLElement, draw: typeof renderMermaid) {
  const source = code.textContent ?? "";
  if (!source.trim()) return;
  const result = await draw(source, "light");
  if ("error" in result) return;
  const picture = code.ownerDocument.createElement("div");
  picture.className = "print-diagram";
  picture.innerHTML = result.svg;
  code.parentElement?.replaceWith(picture);
}

export async function drawDiagrams(root: HTMLElement, draw = renderMermaid): Promise<void> {
  const blocks = [...root.querySelectorAll<HTMLElement>("pre > code.language-mermaid")];
  await Promise.all(blocks.map((code) => drawDiagram(code, draw)));
}
