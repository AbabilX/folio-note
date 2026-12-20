import type { Editor } from "@tiptap/core";
import type { Plugin } from "@tiptap/pm/state";
import { parsePageContent } from "../content/parse-page-content";

function isHistoryPlugin(plugin: Plugin): boolean {
  return (plugin as unknown as { key: string }).key.startsWith("history$");
}

function forgetUndoHistory(editor: Editor) {
  const plugins = editor.state.plugins;
  const withoutHistory = editor.state.reconfigure({ plugins: plugins.filter((plugin) => !isHistoryPlugin(plugin)) });
  editor.view.updateState(withoutHistory.reconfigure({ plugins }));
}

export function replaceContentOutsideHistory(editor: Editor, storedContent: string) {
  editor
    .chain()
    .command(({ tr }) => {
      tr.setMeta("addToHistory", false);
      return true;
    })
    .setContent(parsePageContent(storedContent) ?? "", { emitUpdate: false })
    .run();
  forgetUndoHistory(editor);
}
