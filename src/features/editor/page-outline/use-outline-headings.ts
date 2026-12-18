import type { Transaction } from "@tiptap/pm/state";
import type { Editor } from "@tiptap/react";
import { useEffect, useState } from "react";
import { readHeadings, sameHeadings, type OutlineHeading } from "./outline-headings";

export function useOutlineHeadings(editor: Editor): OutlineHeading[] {
  const [headings, setHeadings] = useState<OutlineHeading[]>(() => readHeadings(editor.state.doc));

  useEffect(() => {
    function refresh() {
      const next = readHeadings(editor.state.doc);
      setHeadings((previous) => (sameHeadings(previous, next) ? previous : next));
    }
    function refreshWhenTextChanges({ transaction }: { transaction: Transaction }) {
      if (transaction.docChanged) refresh();
    }
    refresh();
    editor.on("transaction", refreshWhenTextChanges);
    return () => {
      editor.off("transaction", refreshWhenTextChanges);
    };
  }, [editor]);

  return headings;
}
