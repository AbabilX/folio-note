import { DragDropVerticalIcon, PlusSignIcon } from "@hugeicons/core-free-icons";
import { IS_MAC } from "../../../lib/shortcuts/platform";
import { iconSvg } from "../link-card/link-card-icon";

const ALT_NAME = IS_MAC ? "Option" : "Alt";

export interface HandleElements {
  root: HTMLDivElement;
  plus: HTMLButtonElement;
  grip: HTMLButtonElement;
}

function handleButton(className: string, icon: Parameters<typeof iconSvg>[0], title: string, label: string): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.tabIndex = -1;
  button.className = `block-handle ${className}`;
  button.title = title;
  button.setAttribute("aria-label", label);
  button.append(iconSvg(icon, 16));
  return button;
}

export function createHandleElements(): HandleElements {
  const root = document.createElement("div");
  root.className = "block-handles";
  const plus = handleButton("block-plus", PlusSignIcon, `Click to add below, ${ALT_NAME}-click to add above`, "Add a block below");
  const grip = handleButton("block-grip", DragDropVerticalIcon, "Drag to move, click for options", "Block options");
  root.append(plus, grip);
  return { root, plus, grip };
}
