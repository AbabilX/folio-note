const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

type IconShapes = [string, Record<string, string>][];

function kebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

export function iconSvg(icon: unknown, size: number): SVGSVGElement {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", String(size));
  svg.setAttribute("height", String(size));
  svg.setAttribute("fill", "none");
  for (const [tag, attributes] of icon as IconShapes) {
    const shape = document.createElementNS(SVG_NAMESPACE, tag);
    for (const [name, value] of Object.entries(attributes)) {
      if (name !== "key") shape.setAttribute(kebabCase(name), value);
    }
    svg.appendChild(shape);
  }
  return svg;
}
