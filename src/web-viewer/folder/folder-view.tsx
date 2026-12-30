import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useViewerStore } from "../../stores/viewer-store";
import { onItemChosen } from "../links/item-chooser";
import type { OpenFolder } from "../open-note";
import { NotePage } from "../page/note-page";
import { FileItem } from "./file-item";
import { ItemList } from "./item-list";
import "./folder.css";

/** The folder says "shown" once. Its pages do not say it again at each choice. */
const alreadySaid = () => {};

export function FolderView({ folder, onShown }: OpenFolder & { onShown: () => void }) {
  const [chosen, setChosen] = useState(0);
  const itemRef = useRef<HTMLDivElement>(null);
  const followedLink = useRef(false);
  const item = folder.items[chosen];

  // After the first item is drawn: effects of children run first.
  useLayoutEffect(onShown, []);

  useEffect(
    () =>
      onItemChosen((next) => {
        if (next >= folder.items.length) return;
        followedLink.current = true;
        setChosen(next);
        window.scrollTo(0, 0);
      }),
    [folder],
  );

  // The clicked link is gone with its page: the keyboard goes on from the new one.
  useEffect(() => {
    if (followedLink.current) itemRef.current?.focus({ preventScroll: true });
    followedLink.current = false;
  });

  function choose(next: number) {
    followedLink.current = false;
    useViewerStore.getState().closeLightbox();
    setChosen(next);
    window.scrollTo(0, 0);
  }

  return (
    <div className="fv-folder">
      <ItemList folder={folder} chosen={chosen} onChoose={choose} />
      <div ref={itemRef} className="fv-folder-item" tabIndex={-1}>
        {item.kind === "page" ? <NotePage key={chosen} {...item} onShown={alreadySaid} /> : <FileItem key={chosen} {...item} />}
      </div>
    </div>
  );
}
