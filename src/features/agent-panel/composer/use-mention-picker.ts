import { type KeyboardEvent, useState } from "react";
import type { TreeNode } from "../../../lib/types";
import { useTreeStore } from "../../../stores/tree-store";
import { attachNode } from "../context-chips/attach-node";
import { type Mention, findMention, matchingPages, removeMention } from "../model/mention";

export function useMentionPicker(text: string, setText: (text: string) => void) {
  const nodes = useTreeStore((state) => state.nodes);
  const [mention, setMention] = useState<Mention | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const pages = mention ? matchingPages(nodes, mention.query) : [];

  function track(value: string, caret: number) {
    setMention(findMention(value, caret));
    setActiveIndex(0);
  }

  function choose(node: TreeNode) {
    if (!mention) return;
    attachNode(node.id);
    setText(removeMention(text, mention));
    setMention(null);
  }

  function onKeyDown(event: KeyboardEvent): boolean {
    if (!mention) return false;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex((index) => (index + step + pages.length) % Math.max(pages.length, 1));
    } else if ((event.key === "Enter" || event.key === "Tab") && pages[activeIndex]) {
      choose(pages[activeIndex]);
    } else if (event.key === "Escape") {
      setMention(null);
    } else {
      return false;
    }
    event.preventDefault();
    return true;
  }

  return { open: mention !== null, pages, activeIndex, track, choose, onKeyDown };
}
