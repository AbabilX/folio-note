import type { Editor } from "@tiptap/react";
import type { RefObject } from "react";
import { FindBarPanel } from "./find-bar-panel";
import { useFindBar } from "./use-find-bar";
import "./find-bar.css";

export function FindBar({ editor, rootRef }: { editor: Editor; rootRef: RefObject<HTMLElement | null> }) {
  const controls = useFindBar(editor, rootRef);
  if (!controls.open) return null;
  return <FindBarPanel editor={editor} controls={controls} />;
}
