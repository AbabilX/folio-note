import { useEffect, useRef, useState } from "react";
import { useTreeStore } from "../../../stores/tree-store";
import { oneLineTitle, shownTitle } from "./blank-title";

const RENAME_DELAY = 400;

export function usePageTitle(pageId: number) {
  const node = useTreeStore((state) => state.nodes.find((item) => item.id === pageId));
  const [title, setTitle] = useState(() => oneLineTitle(shownTitle(node?.title)));
  const [icon, setIcon] = useState(node?.icon ?? "");
  const pending = useRef<{ title: string; icon: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (!pending.current) return;
    const { title: nextTitle, icon: nextIcon } = pending.current;
    pending.current = null;
    useTreeStore.getState().rename(pageId, nextTitle, nextIcon);
  };

  const update = (nextTitle: string, nextIcon: string, immediately = false) => {
    setTitle(nextTitle);
    setIcon(nextIcon);
    pending.current = { title: nextTitle, icon: nextIcon };
    if (timer.current) clearTimeout(timer.current);
    if (immediately) flush();
    else timer.current = setTimeout(flush, RENAME_DELAY);
  };

  useEffect(() => flush, []);

  const savedIcon = node?.icon ?? "";
  useEffect(() => {
    if (!pending.current) setIcon(savedIcon);
  }, [savedIcon]);

  return {
    title,
    icon,
    changeTitle: (nextTitle: string) => update(oneLineTitle(nextTitle), icon),
    changeIcon: (nextIcon: string) => update(title, nextIcon, true),
  };
}
