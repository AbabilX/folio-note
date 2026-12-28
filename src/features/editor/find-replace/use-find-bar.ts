import { useEditorState, type Editor } from "@tiptap/react";
import { useRef, useState, type RefObject } from "react";
import { useShortcut } from "../../../lib/shortcuts/use-shortcut";
import { isModalOpen } from "../../new-item/create-new-item";
import { clearFind, goToMatch, readFindState, searchFor } from "./find-commands";
import { editorRootHandlesShortcut } from "./shortcut-target";

function selectedWords(editor: Editor): string {
  const { from, to, empty } = editor.state.selection;
  if (empty) return "";
  const text = editor.state.doc.textBetween(from, to, "\n");
  return text.includes("\n") ? "" : text;
}

export function useFindBar(editor: Editor, rootRef: RefObject<HTMLElement | null>) {
  const [open, setOpen] = useState(false);
  const [showReplace, setShowReplace] = useState(false);
  const [query, setQuery] = useState("");
  const [caseSensitive, setCaseSensitive] = useState(false);
  const [focusRequest, setFocusRequest] = useState(0);
  const focusBeforeFind = useRef<HTMLElement | null>(null);
  const counts = useEditorState({
    editor,
    selector: ({ editor: current }) => {
      const state = readFindState(current);
      return { current: state.current, total: state.matches.length, editable: current.isEditable };
    },
  });

  const handlesShortcut = () => !isModalOpen() && editorRootHandlesShortcut(rootRef.current);

  function openBar(withReplace: boolean) {
    if (!open && document.activeElement instanceof HTMLElement) focusBeforeFind.current = document.activeElement;
    const picked = selectedWords(editor);
    const nextQuery = picked || query;
    setOpen(true);
    if (withReplace) setShowReplace(true);
    setQuery(nextQuery);
    setFocusRequest((count) => count + 1);
    searchFor(editor, nextQuery, caseSensitive);
  }

  function changeQuery(text: string) {
    setQuery(text);
    searchFor(editor, text, caseSensitive);
  }

  function toggleCase() {
    setCaseSensitive(!caseSensitive);
    searchFor(editor, query, !caseSensitive);
  }

  function close() {
    setOpen(false);
    setShowReplace(false);
    clearFind(editor);
    focusBeforeFind.current?.focus({ preventScroll: true });
    focusBeforeFind.current = null;
  }

  function step(direction: 1 | -1) {
    if (!open || !handlesShortcut()) return false;
    goToMatch(editor, direction);
  }

  useShortcut("find-in-page", () => (handlesShortcut() ? openBar(false) : false));
  useShortcut("find-replace", () => (handlesShortcut() ? openBar(true) : false));
  useShortcut("find-next", () => step(1));
  useShortcut("find-previous", () => step(-1));

  return {
    open,
    showReplace,
    setShowReplace,
    query,
    changeQuery,
    caseSensitive,
    toggleCase,
    focusRequest,
    counts,
    close,
    step,
  };
}

export type FindBarControls = ReturnType<typeof useFindBar>;
