import type { ReactElement } from "react";

type Element = ReactElement<Record<string, any>>;

export function findElement(tree: unknown, matches: (element: Element) => boolean): Element | null {
  if (Array.isArray(tree)) {
    for (const child of tree) {
      const found = findElement(child, matches);
      if (found) return found;
    }
    return null;
  }
  if (!tree || typeof tree !== "object" || !("props" in tree)) return null;
  const element = tree as Element;
  return matches(element) ? element : findElement(element.props.children, matches);
}

export const findByType = (tree: unknown, name: string) =>
  findElement(tree, (element) => typeof element.type === "function" && element.type.name === name);
